# Desktop-Version (archiviert)

Dies ist die native Desktop-App von *Riskier was!* (.NET 8 / Avalonia UI) im Stand von **Version 1.5.1 (08.12.2026)**.
Sie wird **nicht mehr weiterentwickelt**; gepflegt wird nur noch die Browser-Version im Ordner [`web/`](../../web/).

Der Code ist vollständig und kann bei Bedarf weiterhin gebaut werden (alle Befehle in diesem Ordner ausführen):

```bash
# Starten
dotnet run

# Einzeldatei für Windows (x64)
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true

# Einzeldatei für macOS (Apple Silicon / Intel)
dotnet publish -c Release -r osx-arm64 --self-contained true -p:PublishSingleFile=true
dotnet publish -c Release -r osx-x64 --self-contained true -p:PublishSingleFile=true
```

Voraussetzung: [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0).

Hinweise:
- Die Fragen der Desktop-App liegen in `Data/questions.json`. Diese Datei wird **nicht** mehr mit den Standardfragen der Browser-Version (`web/questions.json`) abgeglichen. Für einen aktuellen Fragenstand die Datei von dort hierher kopieren.
- Eigene Fragen speichert die App im Benutzerordner (Windows: `%APPDATA%\RiskierWas\questions.json`, macOS/Linux: `~/.config/RiskierWas/questions.json`).
- Funktionen ab Version 1.6 der Browser-Version (Rückgängig, Spielende-Bildschirm, Spielstand fortsetzen, Tastatursteuerung …) fehlen hier.
