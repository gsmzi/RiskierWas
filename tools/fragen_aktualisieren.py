#!/usr/bin/env python3
"""Fragenkatalog prüfen und die abgeleiteten Dateien erzeugen.

Einzige Quelle ist web/questions.json. Nach jeder Änderung dort ausführen:

    python3 tools/fragen_aktualisieren.py

Das Skript
- vergibt fehlende IDs (q001, q002, …),
- prüft jede Frage (16 verschiedene Antworten, mindestens eine richtige und
  eine falsche, gültige Altersstufe und Kategorie, keine doppelten Fragen),
- schreibt web/questions-data.js (dieselben Fragen als Skript, damit das Spiel
  auch per Doppelklick ohne Server läuft),
- ergänzt web/questions-history.js: Fingerabdrücke aller bisherigen Fassungen
  jeder Standardfrage. Daran erkennt das Spiel unveränderte Standardfragen in
  einem im Browser gespeicherten Stand und ersetzt sie durch die neue Fassung.

Wird eine Standardfrage ganz gestrichen, bleiben ihre Fingerabdrücke im Verlauf
(dann mit „-“ statt einer ID ersetzen) und ihr Fragetext kommt in „retired“, damit
das Spiel sie aus gespeicherten Ständen entfernt.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
QUESTIONS = os.path.join(WEB, 'questions.json')
DATA_JS = os.path.join(WEB, 'questions-data.js')
HISTORY_JS = os.path.join(WEB, 'questions-history.js')

AGES = {10, 13, 16}
# Muss zu CATEGORIES in web/app.js passen
CATEGORIES = [
    'Geografie',
    'Geschichte & Politik',
    'Natur & Tiere',
    'Wissenschaft & Technik',
    'Sprache & Literatur',
    'Musik, Film & Kunst',
    'Religion & Mythen',
    'Sport & Spiele',
]
KEY_ORDER = ['Id', 'Text', 'Selected', 'Age', 'Category', 'Answers']


def fnv1a(s, basis):
    """FNV-1a (32 Bit) über UTF-16-Codeeinheiten, wie charCodeAt in JavaScript."""
    h = basis
    data = s.encode('utf-16-le')
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def question_hash(q):
    """Fingerabdruck aus Fragetext und Antworten (wie questionHash in app.js)."""
    parts = [str(q.get('Text') or '').strip()]
    for a in q.get('Answers') or []:
        parts.append('\u0002'.join([
            str(a.get('Text') or '').strip(),
            '1' if a.get('Correct') is True else '0',
            str(a.get('Comment') or '').strip(),
        ]))
    s = '\u0001'.join(parts)
    return '%08x%08x' % (fnv1a(s, 0x811C9DC5), fnv1a(s, 0x01000193))


def read_js_json(path, prefix):
    if not os.path.exists(path):
        return None
    s = open(path, encoding='utf-8').read()
    if prefix not in s:
        sys.exit(f'{path}: {prefix} nicht gefunden')
    return json.loads(s[s.index(prefix) + len(prefix):].strip().rstrip(';'))


def write_text(path, text):
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(text.replace('\r\n', '\n'))


def main():
    questions = json.load(open(QUESTIONS, encoding='utf-8'))
    errors = []

    used = {q['Id'] for q in questions if q.get('Id')}
    nums = [int(m.group(1)) for i in used if (m := re.fullmatch(r'q(\d+)', i))]
    next_num = max(nums, default=0) + 1
    for q in questions:
        if not q.get('Id'):
            q['Id'] = f'q{next_num:03d}'
            next_num += 1

    seen_ids, seen_texts = set(), set()
    for q in questions:
        label = f"{q['Id']} „{q.get('Text', '')[:50]}“"
        if q['Id'] in seen_ids:
            errors.append(f'{label}: ID doppelt')
        seen_ids.add(q['Id'])
        text = str(q.get('Text') or '').strip()
        if not text:
            errors.append(f'{label}: Fragetext fehlt')
        if text in seen_texts:
            errors.append(f'{label}: Frage doppelt')
        seen_texts.add(text)
        if q.get('Age') not in AGES:
            errors.append(f'{label}: Altersstufe fehlt oder ungültig')
        if q.get('Category') not in CATEGORIES:
            errors.append(f"{label}: Kategorie fehlt oder ungültig ({q.get('Category')!r})")
        answers = q.get('Answers') or []
        texts = [str(a.get('Text') or '').strip() for a in answers]
        if len(answers) != 16:
            errors.append(f'{label}: {len(answers)} statt 16 Antworten')
        if len(set(texts)) != len(texts):
            errors.append(f'{label}: doppelte Antworten')
        if '' in texts:
            errors.append(f'{label}: leere Antwort')
        if not any(a.get('Correct') is True for a in answers):
            errors.append(f'{label}: keine richtige Antwort')
        if all(a.get('Correct') is True for a in answers):
            errors.append(f'{label}: keine falsche Antwort')

    if errors:
        print('Fehler im Fragenkatalog:')
        for e in errors:
            print(' -', e)
        sys.exit(1)

    questions = [{k: q.get(k) for k in KEY_ORDER} | {k: v for k, v in q.items() if k not in KEY_ORDER}
                 for q in questions]
    out = json.dumps(questions, ensure_ascii=False, indent=2)
    write_text(QUESTIONS, out + '\n')
    write_text(DATA_JS, 'window.DEFAULT_QUESTIONS = ' + out + ';\n')

    history = read_js_json(HISTORY_JS, 'window.DEFAULT_QUESTION_HISTORY =') or {}
    hashes = history.get('hashes', {})
    texts = history.get('texts', {})
    for q in questions:
        hashes[question_hash(q)] = q['Id']
        texts[q['Text'].strip()] = q['Id']
    # Fragen, die nicht mehr im Katalog stehen: Fingerabdruck „-“ bzw. alter Text in „retired“
    history = {'hashes': dict(sorted(hashes.items())), 'texts': dict(sorted(texts.items())),
               'retired': sorted(set(history.get('retired', [])))}
    write_text(HISTORY_JS,
               '// Automatisch erzeugt von tools/fragen_aktualisieren.py – nicht von Hand ändern.\n'
               '// Fingerabdrücke und Fragetexte früherer Fassungen der Standardfragen.\n'
               'window.DEFAULT_QUESTION_HISTORY = '
               + json.dumps(history, ensure_ascii=False, indent=0) + ';\n')

    from collections import Counter
    print(f'{len(questions)} Fragen in Ordnung.')
    print('Altersstufen:', dict(sorted(Counter(q["Age"] for q in questions).items())))
    print('Kategorien:', dict(Counter(q["Category"] for q in questions)))
    print(f'Verlauf: {len(hashes)} Fassungen, {len(texts)} Fragetexte.')


if __name__ == '__main__':
    main()
