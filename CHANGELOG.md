# Changelog

## [2.1] - 2026-12-08
### Added
- 10 neue Bibelfragen mit Fallen und Bibelstellen in den Kommentaren (gegen die Lutherbibel 2017 geprüft): Tiere in der Bibel, was in der Weihnachtsgeschichte wirklich steht, Könige (Unterstufe); Zahlenangaben, Ereignisse auf Bergen, „Ich bin“-Worte Jesu, Bücher des Neuen Testaments (Mittelstufe); neue Namen, Berufe, Frauen der Bibel (Oberstufe).

### Changed
- Fach „Religion & Mythen“ heißt jetzt „Religion“; die Frage nach griechischen Göttern steht unter „Geschichte & Politik“. Gespeicherte Stände und Einstellungen werden automatisch umgestellt.

## [2.0] - 2026-12-08
### Added
- Fächer als zweiter Filter bei der Fragenauswahl (Geografie, Geschichte & Politik, Natur & Tiere, Wissenschaft & Technik, Sprache & Literatur, Musik, Film & Kunst, Religion & Mythen, Sport & Spiele); im Editor einstellbar.
- Unveränderte Standardfragen in einem im Browser gespeicherten Stand werden automatisch durch die neue Fassung ersetzt; doppelte alte und neue Fassungen werden zusammengeführt. Selbst bearbeitete Fragen bleiben erhalten.
- Punkte von Hand korrigieren (− / + an den Team-Karten, rückgängig machbar).
- Optionaler Spannungsmodus: erster Klick markiert, zweiter Klick oder Enter deckt auf.
- Kurze Töne bei richtig, falsch und Spielende (abschaltbar, Taste M).
- Vollbild-Knopf im Spiel.
- Prüfhinweise im Frageneditor (⚠ bei doppelten Antworten, fehlender richtiger oder falscher Antwort, falscher Anzahl) und Filter „Nur Fragen mit Hinweisen“.
- Installierbar als App (PWA) und offline spielbar.
- Der Abgleich über Fingerabdrücke ersetzt die Textliste aus 1.9.1 (`web/retired-questions.js` entfällt): Aus dem Katalog gestrichene, unveränderte Fragen werden weiterhin entfernt, selbst bearbeitete aber nicht mehr.
- Skript `tools/fragen_aktualisieren.py`: prüft den Fragenkatalog und erzeugt die abgeleiteten Dateien; Standardfragen haben jetzt feste IDs.

## [1.9.1] - 2026-12-08
### Fixed
- Gespeicherter eigener Fragenstand: Überarbeitete Standardfragen ersetzen jetzt ihre alte Fassung, statt doppelt aufzutauchen (alte Fragetexte in `web/retired-questions.js`).
- Dialoge: Enter löst die markierte Schaltfläche aus; bei markiertem „Abbrechen“ wird nichts bestätigt.
- Zeilenenden der Fragendateien wieder einheitlich (LF im Repository, `.gitattributes`).

## [1.9] - 2026-12-08
### Changed
- 126 der 147 Fragen für Mittelstufe und Oberstufe/Erwachsene überarbeitet: plausible Fallen bei den falschen Antworten, überraschende richtige Antworten, meist etwa 10 richtige zu 6 falschen, mehr erklärende Kommentare.
- Veraltete oder unzuverlässige Fragen ersetzt (z. B. Insektengeschwindigkeiten, Niederschläge, Lebenserwartung, Pkw-Bestände); aktuelle Stände berücksichtigt (Olympia 2024, Euro in Bulgarien 2026, Neuschwanstein UNESCO-Welterbe 2025, Leverkusen Meister 2024).

### Fixed
- Sachfehler korrigiert, u. a. Kaliningrad-Zeitzone, Jersey (gehört nicht zum Vereinigten Königreich), Prenzlau (Brandenburg), Sangerhausen (Sachsen-Anhalt), Eger (mündet in die Elbe), Würm (kein direkter Donau-Zufluss), Armstrongs aberkannte Tour-Siege, Simbabwe-Dollar, Flagge Afghanistans.
- Doppelte Antworten (z. B. Calcium, Stickstoff, Argon, Panama, Donau, Karpaten) und falsche Kommentare (Dutschke, Erhard, Mozart, Apollon) bereinigt.

## [1.8.2] - 2026-12-08
### Changed
- Auch die 18 älteren Unterstufen-Fragen sind schwerer, mit plausiblen Fallen und Erklärungen (z. B. Ludwigshafen/Neu-Ulm bei Städten in Baden-Württemberg, Ginsterkatze und Katzenbär bei Katzen, Ginkgo und Buchsbaum bei Nadelbäumen, Franken und Rheinland bei Bundesländern, Hauff und Andersen bei Grimm, 1/51/91 bei Primzahlen).
- „Planeten“ ersetzt durch „Welche Himmelskörper sind Monde?“, „Olympia 2012“ durch „Olympia 2024 in Paris“, Primzahlen jetzt bis 100, Quadratzahlen bis 400.

### Fixed
- Monopoly: „Rathausplatz“ statt „Rathausstraße“; Jünger Jesu ohne doppelte, ununterscheidbare Namen; Tippfehler (Canasta, Rommé) und falsche Kommentare (Hyäne ist kein Hund, Skorpion ist ein Spinnentier) korrigiert.

## [1.8.1] - 2026-12-08
### Changed
- Die 25 neuen Unterstufen-Fragen sind deutlich schwerer: Die falschen Antworten sind jetzt plausible Fallen (z. B. Weberknecht bei Insekten, Flugsaurier bei Vögeln, Kreuzotter und Blindschleiche bei „legen Eier“, Nils Holgersson und Pettersson & Findus bei Astrid Lindgren, Kohlrabi bei „wächst unter der Erde“, „genau 1 m“ bei „mehr als 1 m“), dazu überraschende richtige Antworten (Pinguin in Afrika, Floh als Insekt). Mathe mit Quersumme und Punkt-vor-Strich, ß/ss mit schwierigeren Wörtern, Englisch mit ähnlich klingenden Wörtern.
- „Welche davon sind Kontinente?“ ersetzt durch „Welche Länder liegen ganz oder teilweise in Asien?“, „Organe des Menschen“ durch „Was gehört zum Verdauungssystem?“.

## [1.8] - 2026-12-08
### Added
- 25 neue Fragen für die Unterstufe (Klasse 5–7): Biologie (Insekten, Vögel, Amphibien, Fische, Winterschlaf, Eier, Pflanzenfresser, Organe, Gemüse), Erdkunde (Nachbarländer, Kontinente, Tiere Afrikas, Rhein-Städte, Flüsse in Baden-Württemberg), Mathe (Teilbarkeit durch 3, Rechnungen, Längen), Deutsch (Adjektive, ß/ss), Englisch, Geschichte (Römer, Ägypten), Musik, Sport und Kinderbücher. Unterstufe jetzt 43 Fragen, insgesamt 190.
- Neue Standardfragen werden nach einem Update automatisch in einen im Browser gespeicherten eigenen Fragenstand übernommen; selbst gelöschte Standardfragen kommen dabei nicht zurück.

## [1.7] - 2026-12-08
### Added
- Fragenauswahl nach Altersstufe direkt auf dem Startbildschirm: Unterstufe (ab 10), Mittelstufe (ab 13), Oberstufe & Erwachsene (ab 16), mehrere kombinierbar, dazu „Anzahl Fragen“ oder „alle“. Die Fragen werden zufällig gezogen.
- Alle 165 Standardfragen haben eine Altersstufe (neues Feld `Age`: 10, 13 oder 16): 18 Unterstufe, 48 Mittelstufe, 99 Oberstufe & Erwachsene.
- Frageneditor: Altersstufe pro Frage einstellbar und in der Liste sichtbar.
- Einstellungen des Startbildschirms (Teams, Altersstufen, Anzahl, Punkteverfall) bleiben im Browser gespeichert.

### Changed
- Frageneditor, Laden/Wiederherstellen und Reihenfolge-Option liegen jetzt unter „Weitere Optionen & eigene Fragen“.
- Die Häkchen im Editor gelten nur noch, wenn „im Frageneditor angehakte Fragen verwenden“ aktiv ist. Das schaltet sich automatisch ein, sobald man im Editor Häkchen ändert.
- Eigene, früher gespeicherte Fragenstände ohne Altersstufe übernehmen sie automatisch von gleichlautenden Standardfragen; unbekannte Fragen gelten als „ab 16“.

## [1.6] - 2026-12-08
### Changed
- Die Desktop-Version (Avalonia) wird nicht mehr weiterentwickelt und liegt unverändert in `archiv/desktop/`. Das Projekt besteht ab jetzt aus der Browser-Version in `web/`.
- README auf die Browser-Version umgestellt; defekte lokale Links (`file:///c:/…`) entfernt.

### Added
- Browser: Schaltfläche „↶ Rückgängig“ (auch Strg+Z, ← oder Bild↑) nimmt Fehlklicks, Weitergeben und „Nächste Frage“ Schritt für Schritt zurück.
- Browser: Fortschrittsanzeige „Frage x von y“; nach der letzten Frage erscheint ein Ergebnisbildschirm mit Rangliste und Sieger statt wieder von vorn zu beginnen.
- Browser: Option „Fragen in zufälliger Reihenfolge“ auf dem Startbildschirm.
- Browser: Der Spielstand wird laufend im Browser gesichert; nach „Zurück“ oder Neuladen kann das Spiel mit „Spiel fortsetzen“ weitergespielt werden. „Zurück“ fragt vorher nach.
- Browser: Tastatur- und Presenter-Steuerung: Leertaste = Weitergeben, → / Bild↓ = Nächste Frage, P = Pause, F = Vollbild; in Dialogen Enter/Escape.
- Browser-Editor: Ungespeicherte Änderungen werden am Speichern-Knopf markiert; beim Verlassen fragt der Editor „Speichern / Verwerfen / Im Editor bleiben“, beim Schließen des Tabs warnt der Browser. Strg+S speichert. Anzeige „x von y ausgewählt“.

## [1.5.1] - 2026-12-08
### Fixed
- Desktop: Aufgedeckte Antworten bleiben nicht mehr aufgedeckt, wenn eine Frage in einem weiteren Spiel oder Durchgang wieder drankommt.
- Desktop: Das Mischen der Antworten verändert die Reihenfolge in der Fragenliste nicht mehr.
- Desktop: „Speichern“ schreibt in den Benutzerordner statt in den (evtl. schreibgeschützten) Programmordner.
- Desktop: Startbildschirm zeigt nur so viele Namensfelder wie Teams gewählt sind; Namen und Einstellungen bleiben beim Zurückkehren erhalten.
- Desktop: Beendete Spiele werden von den Teams abgemeldet (Speicherleck).
- Browser: Nach der letzten falschen Antwort werden die übrigen Antworten automatisch aufgedeckt.
- Browser: Fragendateien mit kleingeschriebenen Schlüsseln werden korrekt gelesen.
- Browser: Verschieben im Editor berücksichtigt Filter und Suche; dieselbe Datei kann mehrfach geladen werden; Teamnamen mit Anführungszeichen werden korrekt angezeigt.
- Beide: Punkteverfall stoppt und „Weitergeben“ ist gesperrt, sobald eine Frage fertig aufgedeckt ist.
- Fragen: Bismarck starb 1898; Tippfehler „Dreifarbdruck“ korrigiert.

### Added
- Beide: Schaltfläche „Standardfragen wiederherstellen“ und Anzeige, woher die geladenen Fragen stammen.

## [1.5] - 2026-08-18
### Added
- Vollwertige Browser-Version (`web/`) hinzugefügt – ohne Installation und ohne Abhängigkeiten auf allen Geräten (Mac, Windows, iPad, iPhone, Android) spielbar.
- Versionshinweis und Danksagung aktualisiert (Matthias Zimmer, ChatGPT und Gemini).

## [1.4] - 2026-08-16
### Added
- Portierung auf Avalonia UI – läuft nun plattformübergreifend nativ auf macOS (Apple Silicon & Intel), Windows und Linux.
- Modernes Dark Theme mit optimierten UI-Elementen und Dialogen.
- Vollständige Absicherung aller Datenbindungen und Übergänge.

## [1.3] - 2025-11-09
### Added
- Zoom-Steuerung im Spielfeld – Schaltflächen zum Verkleinern und Vergrößern passen alle Texte dynamisch an die aktuelle Spielsituation an.

### Changed
- Überarbeitete Hover- und Fokuszustände der Antwortfelder für ein klareres Feedback beim Beantworten.

## [1.2] - 2025-10-21
### Fixed
- Rundenscore wird beim Weitergeben und beim Start der nächsten Frage automatisch dem Team gutgeschrieben, sodass keine erspielten Punkte verloren gehen.

## [1.1] - 2023-08-26
### Added
- Fortschrittsbalken für Punkteverfall – zeigt beim Spielen den aktuellen Verfallsfortschritt an.
- Einstellbare Zeit für Punkteverfall – Dauer des Punktabzugs kann im Startbildschirm konfiguriert werden.
- Frageneditor mit Sortierfunktion – Fragen lassen sich jetzt im Editor nach oben oder unten verschieben.
- Filter „nur ausgewählte Fragen“ – im Editor können optional nur markierte Fragen angezeigt und bearbeitet werden.
- Verbesserter Editor-Aufbau – Lösch-Button rechts neben dem Fragetext, neue Icons und optimiertes Layout.
- Optische Verfeinerungen – u. a. deutlichere Hervorhebung des aktiven Teams und überarbeitete Fortschrittsanzeige.

## [1.0] - 2023-08-23
### Added
- Initiale Veröffentlichung.
