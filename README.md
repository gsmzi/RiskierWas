# Riskier was! (Web & Desktop – Cross-Platform)

*Riskier was!* ist ein Quiz- und Partyspiel. Es kann **direkt im Browser** (auf jedem Mac, PC, Tablet, Smartphone) ohne Installation gespielt werden oder als **native Desktop-App** (macOS, Windows, Linux via .NET 8 / Avalonia UI).

---

## 🌐 1. Browser-Version (Zero Installation)
Die Browser-Version befindet sich im Ordner [`web/`](file:///c:/Users/m-zim/Git/RiskierWas/web/):

- **Lokal spielen:** Einfach einen Doppelklick auf [`web/index.html`](file:///c:/Users/m-zim/Git/RiskierWas/web/index.html) machen – öffnet sofort in Safari, Chrome, Edge oder Firefox.
- **Online über GitHub Pages:** Den Ordner `web/` bzw. das Repository auf GitHub Pages aktivieren, um das Spiel weltweit über einen Web-Link (z. B. `https://gsmzi.github.io/RiskierWas/`) spielbar zu machen.

---

## 💻 2. Desktop-Version (.NET 8 & Avalonia UI)

### Voraussetzungen
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) (oder neuer).

### Starten (Entwicklung)
```bash
dotnet run
```

### Veröffentlichen (Standalone / Native Builds)

#### Für macOS (Apple Silicon: M1 / M2 / M3 / M4)
```bash
dotnet publish -c Release -r osx-arm64 --self-contained true -p:PublishSingleFile=true
```

#### Für macOS (Intel)
```bash
dotnet publish -c Release -r osx-x64 --self-contained true -p:PublishSingleFile=true
```

#### Für Windows (x64)
```bash
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
```

---

## Format der Fragen (JSON)
```json
[
  {
    "Text": "Fragetext",
    "Selected": true,
    "Answers": [
      { "Text": "Antwort A", "Correct": true, "Comment": "optional" },
      { "Text": "Antwort B", "Correct": false, "Comment": null }
    ]
  }
]
```
Beide Versionen lesen die Schlüssel auch kleingeschrieben (`text`, `answers`, …); gespeichert wird in der obigen Schreibweise.

**Wo werden Fragen gespeichert?**
- Desktop: „Speichern“ im Editor legt einen eigenen Stand im Benutzerordner an (Windows: `%APPDATA%\RiskierWas\questions.json`, macOS/Linux: `~/.config/RiskierWas/questions.json`). Dieser hat beim Start Vorrang vor den mitgelieferten Fragen in `Data/questions.json`.
- Browser: „Speichern“ sichert im Speicher des jeweiligen Browsers.
- In beiden Versionen setzt „Standardfragen wiederherstellen“ auf die mitgelieferten Fragen zurück.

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
- Programmiert von Matthias Zimmer, ChatGPT und Gemini.
