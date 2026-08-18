# Changelog

## [1.6.0] - 2026-08-18
### Added
- Automatisierte Tests für C#- und Browser-Spielregeln sowie einen CI-Workflow.
- Reproduzierbare Release-Artefakte für Windows, Web, macOS Apple Silicon und macOS Intel.
- macOS-Paketierung mit korrekten Unix-Rechten, App-Icon, Signaturprüfung und optionaler Developer-ID-Notarisierung.
- Validierung importierter Fragen mit verständlichen Fehlermeldungen.

### Changed
- Avalonia auf 11.3.20 aktualisiert und damit die verwundbare transitive D-Bus-Abhängigkeit ersetzt.
- JSON-Export auf ein einheitliches camelCase-Format umgestellt; ältere PascalCase-Dateien bleiben kompatibel.
- Eigene Desktop-Fragen und Absturzprotokolle werden im Benutzerprofil statt im Installationsordner gespeichert.
- Browser-Fragendaten werden aus einer einzigen Quelldatei generiert.
- Tastaturfokus, Dialogsemantik und Textauswahl der Weboberfläche verbessert.

### Fixed
- Desktop-Fragen werden pro Runde geklont und erscheinen beim nächsten Durchlauf nicht mehr aufgedeckt.
- Automatisches Aufdecken funktioniert nun auch nach der letzten falschen Browser-Antwort.
- Ein verfallener Punktewert bleibt nach einer falschen Antwort bestehen.
- Die Pause des Punkteverfalls bewahrt die Restzeit, statt den Countdown neu zu starten.
- ViewModels lösen Event-Abonnements und Timer beim Navigieren zuverlässig.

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
