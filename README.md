# Horizon Browser

Open-world racing games that run in the browser. The hub page is at https://btogs100.github.io/horizon-browser/

| Game | Set in | Status | Page |
| --- | --- | --- | --- |
| Torta Horizon .5 | Costa Sombra, a made-up corner of Mexico | Playable | `torta-horizon/` |
| Pizza Horizon .1 | Timber County, a made-up corner of Colorado | Playable | `pizza-horizon/` |
| Cre-Pasta Horizon .2 | The Noodle Line, a made-up stretch of southern Europe, half in France and half in Italy | Playable | `cre-pasta-horizon/` |
| Chiko Horizon .3 | The Big Lap, a made-up Australia on one island | Playable | `chiko-horizon/` |
| .4, .6 | | Coming | |

Up to eight friends can drive together. Their browsers connect directly with [PeerJS](https://peerjs.com), so there is no game server to keep running.

## Layout

- `index.html`: the hub
- `<game>/`: the page about a game
- `<game>/play/`: the finished game in one file
- `source/<game>/`: the source code, with its own README
- `assets/`: styles and fonts of the pages (fonts under the SIL Open Font License, texts included)

The site is plain HTML without a build step. GitHub Pages serves it from the root of `main`.

To put a new version of a game online, run `npm install && npm run build:single` in its folder under `source/` and copy `dist-single/index.html` to `<game>/play/index.html`.

These are original parody games, not connected to or endorsed by any existing racing series.
