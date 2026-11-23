# Riskier was! 1.6

*Riskier was!* ist ein Quiz- und Partyspiel für Browser, Windows, macOS und Linux. Die Desktop-App verwendet .NET 8 und Avalonia UI; die Browser-Version hat keine externen Laufzeitabhängigkeiten.

## Browser-Version

Die Anwendung liegt unter [web/](web/). [web/index.html](web/index.html) kann direkt geöffnet oder über einen statischen Webserver beziehungsweise GitHub Pages bereitgestellt werden. Die mitgelieferten Fragen funktionieren auch beim direkten Offline-Start.

Eigene Änderungen werden versioniert im Browser gespeichert. „Standardfragen wiederherstellen“ entfernt die lokale Anpassung und lädt wieder den ausgelieferten Katalog.

## Desktop-Version entwickeln

Voraussetzung ist das .NET 8 SDK oder neuer.

```bash
dotnet restore RiskierWas.sln
dotnet run --project RiskierWas.csproj
```

Eigene Fragen und `crash.log` liegen im plattformspezifischen lokalen Anwendungsdatenverzeichnis `RiskierWas`. Der unveränderliche Ausgangskatalog bleibt unter `Data/questions.json` Bestandteil der Anwendung.

## Tests und Qualitätsprüfungen

```bash
dotnet test RiskierWas.sln -c Release
node --test web/tests/core.test.js
pwsh scripts/Sync-QuestionData.ps1 -Check
dotnet list RiskierWas.csproj package --vulnerable --include-transitive
```

Der CI-Workflow führt Build, C#-Tests, Browser-Kerntests, Datensynchronisierung und NuGet-Sicherheitsprüfung aus.

## Release-Artefakte

Der Workflow „Build release artifacts“ erstellt:

- Windows x64, selbstenthalten
- Linux x64, selbstenthalten
- macOS Apple Silicon (`osx-arm64`)
- macOS Intel (`osx-x64`)
- Browser-ZIP

Die macOS-Artefakte werden auf einem macOS-Runner als `.app` paketiert. Dabei werden die Ausführungsrechte gesetzt, das Bundle geprüft und mit `ditto` archiviert. Ohne konfigurierte Apple-Zugangsdaten entsteht eine Ad-hoc-Signatur für interne Tests. Für reguläre Distribution können folgende Repository-Secrets gesetzt werden:

- `MACOS_CERTIFICATE_P12`, `MACOS_CERTIFICATE_PASSWORD`, `MACOS_KEYCHAIN_PASSWORD`
- `MACOS_CODESIGN_IDENTITY`
- `APPLE_ID`, `APPLE_TEAM_ID`, `APPLE_APP_PASSWORD`

Sind alle Werte vorhanden, signiert der Workflow mit der Developer ID und notarisiert das Archiv.

## Fragenformat

Das kanonische JSON-Format verwendet camelCase:

```json
[
  {
    "text": "Fragetext",
    "selected": true,
    "answers": [
      { "text": "Antwort A", "correct": true, "comment": "optional" },
      { "text": "Antwort B", "correct": false, "comment": null }
    ]
  }
]
```

Beim Import werden zur Rückwärtskompatibilität auch `Text`, `Selected`, `Answers`, `Correct` und `Comment` akzeptiert. Jede Frage muss einen Text, 1 bis 16 nichtleere Antworten sowie mindestens eine richtige und eine falsche Antwort enthalten.

`Data/questions.json` ist die einzige gepflegte Quelle für den ausgelieferten Katalog. Nach Änderungen erzeugt

```powershell
pwsh scripts/Sync-QuestionData.ps1
```

die Offline-Browserdatei `web/questions-data.js` neu.

## Spielregeln

- Richtige Antworten bringen 50, 100, 150, … Punkte.
- Bei einer falschen Antwort verfallen die Punkte der aktuellen Runde, der aktuelle Antwortwert bleibt bestehen und der Zug wechselt.
- „Weitergeben“ schreibt die Rundenpunkte gut und wechselt ohne Risiko zum nächsten Team.
- Optional sinkt der aktuelle Antwortwert in einem einstellbaren Intervall um 10 %. Die Pause bewahrt die verbleibende Zeit.
- Sobald alle richtigen oder alle falschen Antworten aufgedeckt sind, werden die übrigen Antworten automatisch angezeigt.
- Die Schriftgröße kann während des Spiels angepasst werden.

## Danksagung

Nach einer Excel-Makro-Vorlage von Thommes Volz. Programmiert von Matthias Zimmer, ChatGPT und Gemini.
