# Nick's Games

A tiny arcade hub on GitHub Pages. Each game lives in its own folder and
gets one horizontal card on the hub page.

**Live site (once GitHub Pages is enabled):** https://nicolassolley.github.io/games/

## Games

| Game | Folder | Play |
| --- | --- | --- |
| Orb Sucker | `orb-sucker/` | Hold to pull shiny orbs into your circle and absorb them. Let go to blast them back out — dodge the spiky red ones. |

## Adding a game

1. Add the game's files under a new folder, e.g. `my-game/` with its own `index.html`.
2. Copy one `<a class="game-card">` block in `index.html`, point its `href` at the new folder, and update the name, description, and art.
3. Push to `main` — GitHub Pages serves the site automatically.

## Setup notes

- Repository: `NicolasSolley/games` (public)
- GitHub Pages: Settings → Pages → Deploy from a branch → `main`, `/ (root)`
- Hub page: `index.html` at the repo root; game folders sit alongside it.
