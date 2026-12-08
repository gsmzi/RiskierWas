# Riskier was!

*Riskier was!* ist ein Quiz- und Partyspiel, das **direkt im Browser** läuft – auf jedem Mac, PC, Tablet oder Smartphone, ohne Installation.

---

## Spielen
- **Lokal:** Doppelklick auf [`web/index.html`](web/index.html) – öffnet sofort in Safari, Chrome, Edge oder Firefox. (Die `index.html` im Hauptordner leitet ebenfalls dorthin weiter.)
- **Online über GitHub Pages:** GitHub Pages für das Repository aktivieren, dann ist das Spiel über einen Link (z. B. `https://gsmzi.github.io/RiskierWas/`) erreichbar.

Das Spiel besteht nur aus den Dateien im Ordner [`web/`](web/) (HTML, CSS, JavaScript) und braucht keinen Server und keine Abhängigkeiten.

---

## Fragen
Die mitgelieferten Standardfragen liegen zweimal im Ordner `web/`, mit identischem Inhalt:
- `web/questions.json` – die eigentliche Fragendatei,
- `web/questions-data.js` – dieselben Fragen als Skript (`window.DEFAULT_QUESTIONS = [...]`), damit das Spiel auch per Doppelklick ohne Server startet.

Wer die Standardfragen ändert, muss beide Dateien anpassen. Wird der Text einer Standardfrage geändert oder eine Frage entfernt, kommt der alte Fragetext in `web/retired-questions.js`. So wird die alte Fassung aus einem im Browser gespeicherten eigenen Stand entfernt.

### Format (JSON)
```json
[
  {
    "Text": "Fragetext",
    "Selected": true,
    "Age": 13,
    "Answers": [
      { "Text": "Antwort A", "Correct": true, "Comment": "optional" },
      { "Text": "Antwort B", "Correct": false, "Comment": null }
    ]
  }
]
```
`Age` ist die Altersstufe (Mindestalter): `10` = Unterstufe, `13` = Mittelstufe, `16` = Oberstufe & Erwachsene. Fehlt sie, gilt die Frage als „ab 16“. `Selected` ist das Häkchen im Frageneditor und zählt nur, wenn auf dem Startbildschirm „im Frageneditor angehakte Fragen verwenden“ aktiv ist.

Schlüssel werden auch kleingeschrieben gelesen (`text`, `answers`, …); gespeichert wird in der obigen Schreibweise.

**Wo werden Fragen gespeichert?**
- „Speichern“ im Frageneditor sichert einen eigenen Stand im Speicher des jeweiligen Browsers. Er hat beim nächsten Öffnen Vorrang vor den Standardfragen.
- „Speichern unter…“ exportiert die Fragen als JSON-Datei, „Fragen laden…“ liest eine solche Datei wieder ein.
- „Standardfragen wiederherstellen“ setzt auf die mitgelieferten Fragen zurück.

---

## Desktop-Version (archiviert)
Bis Version 1.5.1 gab es zusätzlich eine native Desktop-App (.NET 8 / Avalonia UI). Sie wird **nicht mehr weiterentwickelt** und liegt unverändert in [`archiv/desktop/`](archiv/desktop/). Neue Funktionen (ab 1.6) gibt es nur in der Browser-Version.

---

## Fragenauswahl
Auf dem Startbildschirm wählt man eine oder mehrere Altersstufen und die Anzahl der Fragen; daraus wird zufällig gezogen. Wer gezielt einzelne Fragen spielen will, hakt sie im Frageneditor an (unter „Weitere Optionen & eigene Fragen“).

---

## Spielregeln & Hinweise
- **Punkte:** +50 pro richtiger Antwort (50, 100, 150, ...).
- **Falsche Antwort:** Alle Punkte der aktuellen Runde verfallen, der Zug wechselt zum nächsten Team. Der aktuelle Punktewert bleibt bestehen.
- **Weitergeben:** Die in der aktuellen Runde erspielten Punkte werden auf das Teamkonto verbucht und der Zug wechselt ohne Risiko.
- **Option Punkteverfall:** -10% alle 10 Sekunden (einstellbar auf dem Startbildschirm mit Live-Fortschrittsbalken und Pause-Taste).
- **Automatisches Aufdecken:** Sobald alle richtigen **oder** alle falschen Antworten aufgedeckt wurden.
- **Editor:** Fragen links auswählen, Text und Antworten rechts bearbeiten; Export über „Speichern unter…“.
- **Schriftgröße:** Über die Zoom-Tasten (A− / A+) im Spiel jederzeit anpassbar.
- **Rückgängig:** „↶ Rückgängig“ (oder Strg+Z / ← / Bild↑) nimmt den letzten Schritt zurück, z. B. einen Fehlklick.
- **Spielstand:** Wird laufend im Browser gesichert; „Spiel fortsetzen“ auf dem Startbildschirm spielt ein unterbrochenes Spiel weiter.
- **Tastatur / Presenter:** Leertaste = Weitergeben, → / Bild↓ = Nächste Frage, P = Pause, F = Vollbild.

---

## Danksagung
- Nach einer tollen Excel-Makro-Vorlage von Thommes Volz mit superkreativen Fragen.
- Programmiert von Matthias Zimmer, ChatGPT und Gemini.
