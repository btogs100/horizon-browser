# Torta Horizon .5

An open-world racing game for the browser. It is set in Costa Sombra, a fictional region with coastal towns, desert canyons, jungle highways, colonial plazas and mountain passes.

"Torta Horizon" is a series with entries .1 to .6. This is .5, the first one made. Half a horizon, extra beans.

## Run it

You need Node.js 20.19+ or 22.12+.

```
npm install
npm run dev
```

Then open http://localhost:5180 in a desktop browser with WebGL2 (a current Chrome, Edge, Firefox or Safari).

To make a version you can host anywhere:

```
npm run build          # dist/, a normal website
npm run build:single   # dist-single/index.html, the whole game in one file
npm run preview        # serves dist/ locally
```

`dist/` has to come from a web server, because browsers do not load modules from `file://`. The single file can be opened directly with a double click. A ready-made copy is in `torta-horizon/play/index.html` at the top of this repository.

## Controls

Everything can be changed under Settings > Controls.

| Action                      | Keyboard      | Gamepad         |
| --------------------------- | ------------- | --------------- |
| Accelerate                  | W or ↑        | RT              |
| Brake, reverse              | S or ↓        | LT              |
| Steer                       | A D or ← →    | Left stick      |
| Handbrake                   | Space         | A               |
| Gear up, gear down          | E, Q          | RB, LB          |
| Interact, start event       | F or Enter    | B               |
| Next view, previous view    | C, V          | Y               |
| Pick a view directly        | 1 to 6        |                 |
| Look around, look back      | Mouse drag, B | Right stick, R3 |
| Back on the road            | R             | X               |
| Horn                        | H             | L3              |
| Quick message to the convoy | T             | D-pad left      |
| Headlights                  | L             | D-pad down      |
| Next radio station          | N             | D-pad right     |
| Map                         | M or Tab      | View            |
| Photo mode                  | P             | D-pad up        |
| Menu                        | Esc           | Menu            |

The six views are chase (the default), far chase, first person, dash, hood and bumper, in that order. The game remembers the one you used last.

## The festival

Festival Mediodía is a town of its own, 660 m across, on both sides of the main road. Marigold arches, strings of cut paper and a carpet of dyed sawdust lead from the road to a plaza with a flower painted on the ground. Around it: the sun stage and the brass stage, a wrestling ring, a market, alleys full of games and food, a meadow with kites, paper animals as big as trucks, a tower of fireworks, and a fun park with a big wheel, a roller coaster called La Iguana and a drop tower called No Pica. Drive through all of it. After dark the lanterns go up.

## Convoys: driving together

Up to eight players share the roads, the weather and the time of day. They see each other's cars and paint, on the map too, can touch or not as they like, send short messages, and race each other in any event that has rivals. Open the Convoy page in the menu to start one, to join one from the list, or to join with a code such as `mole-417`.

Nobody has to run a server for it. The browsers of the players connect straight to each other, peer to peer, with [PeerJS](https://peerjs.com):

1. Open the game on the web, at https://btogs100.github.io/horizon-browser/torta-horizon/play/, or open any other copy of it. A file on your disk works too.
2. Choose "Start a convoy" on the Convoy page, then "Copy link", and send the link to your friends. It leads right into your convoy. Those who have the game open already can type the code instead.

"Open to everyone" puts the convoy on a list that all players of this game can read. "Look for open convoys" shows that list.

Good to know:

- **Your internet address.** Players who connect directly can find out each other's internet address (IP). Give links and codes to people you trust, and only turn on "Open to everyone" if you like to meet strangers. The game connects to nobody until you start, join or look for a convoy, and it hangs up when you leave.
- **Who introduces the players.** A PeerJS server does, by default the free public one of the PeerJS project (0.peerjs.com). It learns the code of the convoy and the addresses of the computers, but nothing about the game. A STUN server, by default one from Google, tells each browser its own address. If the PeerJS server goes down, a running convoy drives on, but nobody new can join until it is back.
- **Networks that do not cooperate.** Some mobile networks, companies and schools do not let direct connections through. When two members of a convoy cannot reach each other, another one who can reach both passes their messages on. When there is nobody like that, the game says so, and another network often helps.
- **On claude.ai.** A page that is opened there as an artifact may not connect to other computers. Convoys use the connection of that page instead. They work for the owner and for people the owner has invited, signed in to Claude, and do not meet the convoys on the web.
- Whoever has the code can join. The others in a convoy see the driver name, the car and where it is. "Hide" on the Convoy page takes somebody off your roads.
- Traffic, pedestrians and things you knock over are different for each player. Nobody can pause a race that is shared, and "Beat the clock" events are for one player.
- Whoever calls a race drives its rivals for everybody. If that player leaves, the others race on without them.
- Everybody needs the same version of the game. Players whose versions have different cars see each other in the list, but not on the road.

### With a PeerJS server of your own

At a LAN party without internet, or to be independent of the public server, one of you runs the server that introduces the players. In the project folder:

```
npm install
npm run peerjs                 # the PeerJS server, on port 9000
npm run build
npm run preview -- --host      # hands out the game in the same network
```

The last command prints addresses such as `http://192.168.1.20:4173/`. Add the PeerJS server to it, and everybody who opens the result uses your server: `http://192.168.1.20:4173/?peerjs=192.168.1.20:9000`. "Copy link" keeps that part. When a server does not answer, the Convoy page asks for another address as well.

A copy of the game that was loaded over `https` can only talk to a server with a certificate (`npm run peerjs -- --sslkey key.pem --sslcert cert.pem`). To make your server the usual one, or to add a TURN server that carries the messages where direct connections are not possible, fill in `PEERJS` in `src/brand.js` before you build.

## What there is to do

- Drive around freely in a world 8.2 km across, with 93 km of roads, 24 km of off-road trails, a day and night cycle, four kinds of weather, traffic and pedestrians.
- Enter 22 events of five types: circuits, sprints, street races, cross-country and timed checkpoint runs. Three of them pay a bonus every day, and the calendar shows the next seven days.
- Buy, upgrade, tune and paint 30 cars, from a micro pickup with a cactus in its bed to an electric hypercar. Three rare ones cannot be bought new: win them on the wheel or find them on the market. Upgrades and tuning change the physics, not just a number.
- Trade on El Tianguis, a player market simulated on your computer. It has bids, fees, time limits and price history.
- Spin the Rueda Sabrosa once a day for free, or for in-game credits. The odds are on the screen. Nothing in the game costs real money.
- Find 16 landmarks, the painted boards and the torta stands.
- Take pictures in photo mode.
- Do any of it with up to seven friends.

Progress is saved in the browser by itself. Settings > Save file exports it to a file and reads it back.

## Performance

Settings > Graphics has presets from Low to Ultra, and an automatic resolution that keeps the frame rate up.

`http://localhost:5180/?bench=1` drives a fixed lap through every kind of landscape and reports average, 99th percentile and worst frame time, the time spent in scripts, and the time spent putting new pieces of the world in place. Options: `&seconds=60` for a shorter run, `&fixed=1` for a fixed time step, `&draw=0` to skip the drawing and measure only the script side.

## Tests

```
npm test
```

runs without a screen. It covers the economy, market, wheel, calendar, saves and car physics, drives every car on asphalt and dirt, checks the world for ground above roads and trees on trails, drives everyday traffic around obstacles, and runs whole convoys on a pretend internet with slow lines, broken lines, blocked networks and computers that fall asleep. It takes about 20 seconds.

`tools/test/e2e.mjs` plays the whole loop in a real browser through the real interface: start, drive, finish an event, earn credits, buy a car on the market, spin the wheel, save, reload, import. It needs Playwright and a running dev server:

```
npm install --no-save playwright && npx playwright install chromium
npm run dev                 # in another terminal
node tools/test/e2e.mjs     # or give it the address of a finished build
```

`tools/test/e2e-convoy.mjs` does the same for two players in two browser windows: one starts a convoy, the other joins, they meet on the road, race to the finish and have to see the same result. Then one of them leaves, comes back with the link, and the other one goes. The windows connect with WebRTC, as they do in real life, and the test brings its own PeerJS server. It needs `npm run build:single` first.

## How it is put together

| Folder        | What it does                                                             |
| ------------- | ------------------------------------------------------------------------ |
| `src/series`  | The entries: all data about a region, its cars, events, music and colors |
| `src/world`   | Terrain, roads, towns and plants. Runs in a background worker            |
| `src/render`  | Everything visible. three.js and custom shaders                          |
| `src/vehicle` | The driving model                                                        |
| `src/game`    | Rules: races, rivals, traffic, economy, market, calendar, saves          |
| `src/net`     | Convoys: messages, clocks, race calls, the cars of others                |
| `src/audio`   | Music sequencer, engine and effect synthesis                             |
| `src/ui`      | Menus, HUD, map, photo mode, settings                                    |
| `tools`       | Road planner, model builders, tests                                      |

To add the next entry of the series, see `docs/ADDING-AN-ENTRY.md`. The engine contains no region names, so an entry is only data. A small sample is included: `http://localhost:5180/?entry=_template`.

To rename the game, change `src/brand.js`, plus the title in `index.html`. The address that invitations to a convoy lead to is in `src/brand.js` as well (`HOME`).

## Credits and licenses

The game is original and MIT licensed (`LICENSE`). Third-party parts are listed in `CREDITS.md`, their licenses in `LICENSES.md`.
