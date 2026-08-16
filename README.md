# Riskier was! (Avalonia UI, .NET 8 – Cross-Platform)

*Riskier was!* ist ein Quiz- und Partyspiel, basierend auf Avalonia UI und .NET 8. Es läuft plattformübergreifend nativ auf **macOS (Apple Silicon & Intel)**, **Windows** und **Linux**.

---

## Voraussetzungen
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) (oder neuer).

---

## Starten (Entwicklung)
Führen Sie im Projektverzeichnis aus:
```bash
dotnet run
```
- Die App lädt automatisch `Data/questions.json` neben der Anwendung, falls vorhanden.
- Alternativ können Sie über den Startbildschirm eine beliebige JSON-Datei auswählen.

---

## Veröffentlichen (Standalone / Native Builds)

### Für macOS (Apple Silicon: M1 / M2 / M3 / M4)
```bash
dotnet publish -c Release -r osx-arm64 --self-contained true -p:PublishSingleFile=true
```

### Für macOS (Intel)
```bash
dotnet publish -c Release -r osx-x64 --self-contained true -p:PublishSingleFile=true
```

### Für Windows (x64)
```bash
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
```

---

## Format der Fragen (JSON)
```json
[
  {
    "text": "Fragetext",
    "selected": true,
    "answers": [
      { "text": "Antwort A", "correct": true, "comment": "optional" },
      { "text": "Antwort B", "correct": false, "comment": "optional" }
    ]
  }
]
```

---

## Spielregeln & Hinweise
- **Punkte:** +50 pro richtiger Antwort (50, 100, 150, ...).
- **Falsche Antwort:** Alle Punkte der aktuellen Runde verfallen, der Zug wechselt zum nächsten Team. Der aktuelle Punktewert bleibt bestehen.
- **Weitergeben:** Die in der aktuellen Runde erspielten Punkte werden auf das Teamkonto verbucht und der Zug wechselt ohne Risiko.
- **Option Punkteverfall:** -10% alle 10 Sekunden (einstellbar auf dem Startbildschirm mit Live-Fortschrittsbalken und Pause-Taste).
- **Automatisches Aufdecken:** Sobald alle richtigen **oder** alle falschen Antworten aufgedeckt wurden.
- **Editor:** Fragen links auswählen, Text und Antworten rechts bearbeiten; Export über „Speichern unter…“.
- **Schriftgröße:** Über die Zoom-Tasten (A− / A+) im Spiel jederzeit anpassbar.

---

## Danksagung
- Nach einer tollen Excel-Makro-Vorlage von Thommes Volz mit superkreativen Fragen.
- Programmiert von Matthias Zimmer.
