# Horizon Browser

Open-world racing games that run in the browser. The hub page is at https://btogs100.github.io/horizon-browser/

| Game | Set in | Status | Page |
| --- | --- | --- | --- |
| Torta Horizon .5 | Costa Sombra, a made-up corner of Mexico | Playable | `torta-horizon/` |
| Pizza Horizon .1 | Colorado, USA | Being planned | `pizza-horizon/` |
| .2, .3, .4, .6 | | Coming | |

## Layout

- `index.html`: the hub
- `<game>/`: the page about a game
- `<game>/play/`: the finished game in one file
- `source/<game>/`: the source code, with its own README
- `assets/`: styles and fonts of the pages (fonts under the SIL Open Font License, texts included)

The site is plain HTML without a build step. GitHub Pages serves it from the root of `main`.

To put a new version of Torta Horizon online, run `npm install && npm run build:single` in `source/torta-horizon` and copy `dist-single/index.html` to `torta-horizon/play/index.html`.

These are original parody games, not connected to or endorsed by any existing racing series.
