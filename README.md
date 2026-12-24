# NEXUS PLAY

A lightweight, browser-based gaming hub prototype with a console-inspired dashboard and a playable arcade football demo.

## Run locally

Open `index.html` in a modern browser. No build step or package installation is required.

## Publish with GitHub Pages

1. Open the repository Settings.
2. Select **Pages** in the sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then Save.
5. Wait for the Pages deployment to finish. The site URL will appear in the Pages section.

## Current prototype scope

- Console-inspired NEXUS dashboard.
- Responsive game library and settings panel.
- Single-player arcade football demo (keyboard and touch controls).
- Room interface is currently a visual/local prototype only; room codes do not connect players yet.
- Online multiplayer requires a separately configured realtime backend. Do not put service-role keys or private secrets in frontend code.

## Controls

Use WASD or arrow keys to move. Press Space to shoot. Touch controls are available on supported touch screens.

## Notes

This is an early prototype, not a production multiplayer service. External font loading may depend on network access; system font fallbacks are included.
