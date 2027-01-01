# Cre-Pasta Horizon .2

An open-world racing game for the browser, set in southern Europe. The western half of the map is France, the eastern half is Italy, and the border between them is a noodle.

Thirty years ago two cooks invented the Cre-Pasta, a crepe folded around a plate of pasta. Then they argued about who had thought of it first and tore the recipe down the middle. Six cooks keep the six pages, three in each country. Race them, put the recipe back together, and win the last race to the long table.

This is an original game. The land, the towns, the people, the cars, the menus and the music were all made for it.

"Horizon Browser" is a series of games with numbers from .1 to .6. This is .2, a fifth of a horizon, extra sauce. The other ones so far are Pizza Horizon .1 and Torta Horizon .5.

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

`dist/` has to come from a web server, because browsers do not load modules from `file://`. The single file can be opened directly with a double click. A ready-made copy is in `cre-pasta-horizon/play/index.html` at the top of this repository.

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

## France, Italy and the noodle

Somebody once threw a wet spaghetti at the map, and wherever it stuck became the border. It wanders more than a kilometer from side to side on its way from the Alps to the sea. A bit of Italy lies inside France, a bit of France lies inside Italy, and in Moitié-Metà it runs down the middle of the main street.

West of it: lavender, vineyards, a gorge, a harbor city and pink salt lagoons. You eat at crepe stands. East of it: cypress hills, a town full of towers, a village on a cliff, a mountain lake and a marble quarry. You eat at pasta shacks. Traffic, signs, houses, church bells and warning boards change when you cross.

## The long table

The festival stands on the border, 600 m across, with cobbles on the French side and clay tiles on the Italian one. Between them runs the table, 250 m of it, and the noodle lies down the middle. France has a crepe pan of nine meters that really tosses its crepe, a guinguette with a dance floor, a market, a garden with a hedge maze, a velodrome with seven riders, and a fun park with a macaroni roller coaster. Italy has a pot with a fork that never stops turning, a market, bocce, grapes to step on, a dinner for four hundred, an opera house and a drive-in cinema. The big wheel belongs to both: half of the cabs are macarons, the other half ravioli. Drive through all of it. The lanterns come on after dark.

## The recipe

Each country has three towns, and each town has a cook with one page. Finish two events around a town on the podium and its cook wants to race you. Win, and the page is yours and the next town opens. You can begin on either side and change sides whenever you like. With every page the snow line in the mountains comes down a little further.

When both halves are complete, all six cooks and the two people who tore the recipe race you to the long table. After that you choose the season yourself, and three more events appear for people who always have room for dessert.

If you would rather enter everything from the start, set Settings > Driving > Events to "All open".

## Weather

Clear skies and summer storms come to both countries. The mistral blows on the French side, the sirocco brings dust to the Italian one, mist hangs over water in the morning, and it snows in the mountains. Below the snow line roads are dry. Above it they are not: a car needs about twice the distance to stop. The game puts snow tires on by itself when you drive up into the snow and takes them off again further down (Settings > Driving > Snow tires).

## Convoys: driving together

Up to eight players share the roads, the weather, the snow line and the time of day. They see each other's cars and paint, on the map too, can touch or not as they like, send short messages, and race each other. In a convoy the events of every town are open for everybody. Open the Convoy page in the menu to start one, to join one from the list, or to join with a code such as `basil-417`.

Nobody has to run a server for it. The browsers of the players connect straight to each other, peer to peer, with [PeerJS](https://peerjs.com):

1. Open the game on the web, at https://btogs100.github.io/horizon-browser/cre-pasta-horizon/play/, or open any other copy of it. A file on your disk works too.
2. Choose "Start a convoy" on the Convoy page, then "Copy link", and send the link to your friends. It leads right into your convoy. Those who have the game open already can type the code instead.

"Open to everyone" puts the convoy on a list that all players of this game can read. "Look for open convoys" shows that list.

Good to know:

- **Your internet address.** Players who connect directly can find out each other's internet address (IP). Give links and codes to people you trust, and only turn on "Open to everyone" if you like to meet strangers. The game connects to nobody until you start, join or look for a convoy, and it hangs up when you leave.
- **Who introduces the players.** A PeerJS server does, by default the free public one of the PeerJS project (0.peerjs.com). It learns the code of the convoy and the addresses of the computers, but nothing about the game. A STUN server, by default one from Google, tells each browser its own address. If the PeerJS server goes down, a running convoy drives on, but nobody new can join until it is back.
- **Networks that do not cooperate.** Some mobile networks, companies and schools do not let direct connections through. When two members of a convoy cannot reach each other, another one who can reach both passes their messages on. When there is nobody like that, the game says so, and another network often helps.
- **On claude.ai.** A page that is opened there as an artifact may not connect to other computers. Convoys use the connection of that page instead. They work for the owner and for people the owner has invited, signed in to Claude, and do not meet the convoys on the web.
- Whoever has the code can join. The others in a convoy see the driver name, the car and where it is. "Hide" on the Convoy page takes somebody off your roads.
- Traffic, pedestrians and things you knock over are different for each player. Nobody can pause a race that is shared.
- Hill climbs become races with a common start. Races against the cooks, against the boat and the cheese, and "Beat the clock" events are for one player.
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

- Drive around freely in a region 8.2 km across, with 111 km of roads and streets, 35 km of off-road trails, a day and night cycle, six kinds of weather, traffic, pedestrians, boats and a cable car across the border.
- Enter 57 events of eight types: circuits, sprints, street races, cross-country, deliveries against the clock, hill climbs, six cooks, and two races against things that are not cars: a speedboat called the Flying Ladle and a runaway wheel of cheese. Three events pay a bonus every day, and the calendar shows the next seven days.
- Buy, upgrade, tune and paint 30 cars, from a rolling gnocco to a hypercar called Arrabbiata, with a crepe van, a police car and a truffle hunter in between. Upgrades and tuning change the physics, not just a number.
- Find six hidden cars. People start talking about them once you have a good result in the neighborhood.
- Trade at the flea market, a player market simulated on your computer. It has bids, fees, time limits and price history.
- Flip the crepe once a day for free, or for in-game credits. The odds are on the screen. Nothing in the game costs real money.
- Find 30 landmarks, 50 menu boards, 7 crepe stands and 7 pasta shacks.
- Listen to four radio stations. All of their music is played by the game itself while you drive.
- Take pictures in photo mode.
- Do any of it with up to seven friends.

Progress is saved in the browser by itself. Settings > Save file exports it to a file and reads it back.

## Performance

Settings > Graphics has presets from Low to Ultra, and an automatic resolution that keeps the frame rate up.

`http://localhost:5180/?bench=1` drives a fixed route through both countries and reports average, 99th percentile and worst frame time, the time spent in scripts, and the time spent putting new pieces of the world in place. Options: `&seconds=60` for a shorter run, `&fixed=1` for a fixed time step, `&draw=0` to skip the drawing and measure only the script side.

## Tests

```
npm test
```

runs without a screen. It covers the economy, market, wheel, calendar, saves and car physics, drives every car on asphalt and dirt, checks the world for ground above roads, steps in junctions and trees on trails, plays the story from the first page to the last in three different orders, checks that every race can be reached and that no barrier stands on a course, lets the computer drive every event from start to finish, makes every delivery in the slowest car, drives everyday traffic around obstacles, and runs whole convoys on a pretend internet with slow lines, broken lines, blocked networks and computers that fall asleep.

`tools/test/e2e.mjs` plays the whole loop in a real browser through the real interface: start, drive, finish an event, earn credits, buy a car on the market, flip the crepe, save, reload, import. It needs Playwright and a running dev server:

```
npm install --no-save playwright && npx playwright install chromium
npm run dev                 # in another terminal
node tools/test/e2e.mjs     # or give it the address of a finished build
```

`tools/test/e2e-convoy.mjs` does the same for two players in two browser windows: one starts a convoy, the other joins, they meet on the road, race to the finish and have to see the same result. Then one of them leaves, comes back with the link, and the other one goes. The windows connect with WebRTC, as they do in real life, and the test brings its own PeerJS server. It needs `npm run build:single` first.

## How it is put together

| Folder        | What it does                                                                          |
| ------------- | ------------------------------------------------------------------------------------- |
| `src/series`  | The entry: all data about the region, its cars, events, story, music and colors       |
| `src/world`   | Terrain, border, roads, towns, fields, plants, and the things that move by themselves |
| `src/render`  | Everything visible. three.js and custom shaders                                       |
| `src/vehicle` | The driving model                                                                     |
| `src/game`    | Rules: races, rivals, story, traffic, economy, market, calendar, saves                |
| `src/net`     | Convoys: messages, clocks, race calls, the cars of others                             |
| `src/audio`   | Music sequencer, engine and effect synthesis                                          |
| `src/ui`      | Menus, driving display, map, photo mode, settings                                     |
| `tools`       | Road planner, model builders, tests                                                   |

To build another game of the series on the same engine, see `docs/ADDING-AN-ENTRY.md`. A small sample is included: `http://localhost:5180/?entry=_template`.

To rename the game, change `src/brand.js`, plus the title in `index.html`. The address that invitations to a convoy lead to is in `src/brand.js` as well (`HOME`).

## Credits and licenses

The game is original and MIT licensed (`LICENSE`). Third-party parts are listed in `CREDITS.md`, their licenses in `LICENSES.md`.
