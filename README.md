# 🦭 Robben-Rallye

Eine vollständig spielbare, mobile-first PWA für zwei Spieler auf einem Smartphone. Die Spieler verstecken sechs Robben und suchen anschließend abwechselnd auf dem Feld des Gegners.

## Funktionen

- 10 × 10, 8 × 8 oder 12 × 12 Felder
- Sechs Robben pro Spieler: 1, 1, 2, 2, 3 und 3 Felder
- Vorschau, Kollisionserkennung, zufällige Platzierung
- Verdeckte Übergabebildschirme zwischen den Zügen
- Treffer-, Wasser- und Gewinnanimationen
- Einstellungen, Regeln, Sound und LocalStorage
- Offline-Unterstützung als PWA
- GitHub-Actions-Deployment auf GitHub Pages

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run dev
```

Die lokale Adresse wird von Vite angezeigt, meist `http://localhost:5173`.

## Produktion bauen

```bash
npm run build
npm run preview
```

Für einen anderen Deploy-Pfad:

```bash
PUBLIC_BASE=/unterordner/ npm run build
```

## Als PWA installieren

1. Öffne die veröffentlichte Seite in Chrome oder Safari.
2. iPhone: Teilen → „Zum Home-Bildschirm“.
3. Android: Menü → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.
4. Nach dem ersten Laden ist die App auch offline nutzbar.

## Auf GitHub veröffentlichen

1. Neues GitHub-Repository erstellen und dieses Projekt hochladen:

```bash
git init
git add .
git commit -m "Robben-Rallye initial"
git branch -M main
git remote add origin https://github.com/DEIN-NAME/Robben-Rallye.git
git push -u origin main
```

2. Öffne auf GitHub `Settings` → `Pages`.
3. Wähle unter „Build and deployment“ die Quelle `GitHub Actions`.
4. Der Workflow baut und veröffentlicht die App automatisch bei jedem Push auf `main`.

Die veröffentlichte URL lautet normalerweise:

`https://DEIN-NAME.github.io/Robben-Rallye/`

Der Basis-Pfad wird im Workflow automatisch aus dem Repository-Namen gesetzt.
