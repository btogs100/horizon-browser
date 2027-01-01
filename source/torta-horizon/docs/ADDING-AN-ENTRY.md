# Adding an entry to the series

An entry (.1, .2, .3, .4, .6) is a folder of data in `src/series/`. The engine in `src/world`, `src/render`, `src/vehicle`, `src/game` and `src/ui` never mentions a region by name, so a new entry should not need engine changes.

There is a complete small example in `src/series/_template`. It is a 4 km island with one town, five roads, one trail and four events. Run the game and open `http://localhost:5180/?entry=_template` to drive on it.

## Steps

1. Copy `src/series/_template` to a new folder, for example `src/series/media-luna`.
2. Edit `region.js`: the land, towns and roads.
3. Work out the roads: `node tools/bake-roads.mjs media-luna`. This finds a route over the terrain for every link and writes `roads.baked.js`. It takes from a few seconds to a few minutes, depending on the size.
4. Edit `places.js`: the festival, landmarks and title picture.
5. Place the small things: `node tools/bake-places.mjs media-luna`. This finds level, dry spots for landmarks, boards and stands and writes `places.baked.js`. Run it again after every road bake.
6. Edit `events.js`, `index.js` and whatever else should differ.
7. Register the entry in two places:
   - `src/series/regions.js`: import `region.js`, `roads.baked.js` and `places.baked.js`, and add one line to `REGIONS`. The background worker that builds the world reads this.
   - `src/series/index.js`: give the matching line in `ENTRIES` a `load` function and set `status` to `'ready'`.
8. Open `?entry=media-luna`. To make it the entry that starts by default, change the default in `loadEntry`.
9. Run `npm test`. The world tests check every registered region: no ground above a road, no trees on a trail, and a valid course for every event.

Each entry keeps its own save (`torta-horizon.<entry id>` in localStorage). Settings are shared by all entries.

## The files

| File                                                        | What it holds                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.js`                                                  | Gathers the files below, plus the start position, starting credits, starter cars, traffic mix and shop sign texts. Optional: `convoy: { words: ['taco', …] }`, the words for convoy codes, three to ten plain lowercase letters each. `news: { title, text }` is told once to players who come back with an older save; raise `TIPS` in `src/game/store.js` when there is something new to say |
| `region.js`                                                 | Coast, biomes, terrain features, rivers, towns, road graph, trails                                                                                                                                                                                                                                                                                                                             |
| `roads.baked.js`                                            | Written by `tools/bake-roads.mjs`. Do not edit                                                                                                                                                                                                                                                                                                                                                 |
| `places.js`                                                 | Title picture, festival layout, landmarks, beach dressing, shop signs                                                                                                                                                                                                                                                                                                                          |
| `places.baked.js`                                           | Written by `tools/bake-places.mjs`. Do not edit                                                                                                                                                                                                                                                                                                                                                |
| `cars.js`                                                   | Car roster with prices, colors, engine sounds and physics numbers                                                                                                                                                                                                                                                                                                                              |
| `car-designs.mjs`, `car-designs-more.mjs`, `car-shapes.mjs` | Blueprints for the car bodies and small helpers for drawing them. Read by the model builder only, never by the game                                                                                                                                                                                                                                                                            |
| `events.js`                                                 | Races and challenges                                                                                                                                                                                                                                                                                                                                                                           |
| `calendar.js`                                               | Optional. Names of the time slots and a theme for each weekday: which events it prefers, at what hour, in what weather                                                                                                                                                                                                                                                                         |
| `music.js`                                                  | Radio stations, race music and menu music                                                                                                                                                                                                                                                                                                                                                      |
| `palette.js`                                                | Sky colors by sun height, weather recipes, water, dust, interface colors                                                                                                                                                                                                                                                                                                                       |
| `people.js`                                                 | Rivals, market sellers, radio host lines                                                                                                                                                                                                                                                                                                                                                       |
| `assets/*.glb`                                              | Built models                                                                                                                                                                                                                                                                                                                                                                                   |

The template borrows cars, models, music and people from Costa Sombra. A real entry can do the same at first and replace them one by one.

## Coordinates and units

Meters, with `+x` east, `+z` south and sea level at `y = 0`. The middle of the map is `0, 0`. Angles in `places.js` are degrees; `rot` in a town is radians. A yaw of 0 faces `+z`.

## region.js

- `size`: width of the playable square. Use a power of two (4096, 8192).
- `coast`: outline of the land as a list of points. `cliffs` marks where the shore is steep.
- `biomes`: the first one is the default and covers whatever the others leave. The rest have `areas` (ellipses with soft edges). Each biome has a `relief` recipe (`hills`, `ridges`, `dunes` and so on, see `src/world/terrain.js`), ground tints and a plant mix. Plant names are the keys of `PLANTS` in `src/world/scatter.js`.
- `features`: shaped ground. `flat` levels a pad (every town and the festival need one; towns get theirs by themselves), `pit` digs a stepped mine, `cenote` a round sinkhole with water, `volcano` a cone with a crater.
- `towns`: street grids given by center lines in town coordinates. `gates` are the points where country roads connect; a gate `s` of town `ensayo` becomes road node `ensayo.s`.
- `nodes` and `links`: the road graph. Each link is `[from, to, class, name]` and the class is `highway`, `road`, `dirt` or `runway`.
- `trails`: off-road routes for cross-country events.

## events.js

| Field             | Meaning                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`            | `circuit`, `sprint`, `street`, `cross` (off-road) or `clock` (timed checkpoints)                                                                                                            |
| `route` / `trail` | Road nodes in order, or the name of a trail                                                                                                                                                 |
| `closed`, `laps`  | For circuits                                                                                                                                                                                |
| `tier`            | 1 to 4. Higher tiers open at higher festival levels. Tier 4 is for finals and never appears in the daily calendar                                                                           |
| `hour`, `weather` | Time of day, and optionally fixed weather                                                                                                                                                   |
| `heat`            | Suggested performance index. Rivals bring cars near it; the player may bring anything                                                                                                       |
| `ref`             | Seconds a good driver needs in a car of that index. Medal times and target times follow from it. To measure it, start the event, type `__torta.autopilot()` in the browser console and wait |
| `gates`           | Number of checkpoints for `clock` events                                                                                                                                                    |
| `pay`             | Credits for first place                                                                                                                                                                     |

The festival calendar picks three events a day from this list, always at least one that a new player can enter. Without a `calendar.js` every day is an open day.

## Cars

A car in `cars.js` points at a node in `cars.glb` with `model`. Its `phys` block holds weight, power, drive, gears, wheelbase, grip and so on. The performance index, the shop bars and the rivals all use the same physics model, so there are no separate display numbers to keep in step.

- `engine` names a sound in `src/audio/engine-synth.js`: `twin`, `triple`, `four`, `five`, `boxer`, `boxer6`, `six`, `v8`, `v8t` (flat-plane), `v8s` (supercharged), `v10`, `v12`, `diesel` or `ev`.
- `look` is optional: the finish, stripes or flames the car wears when it is new, for example `look: { pattern: 'llamas', c1: '#ff7b1c', c2: '#ffd23f' }`. The names are those of the paint shop in `src/game/liveries.js`.
- `rare: true` keeps a car out of the dealership and out of the hands of rivals. It is a prize on the wheel and turns up on the market now and then.
- Cars with `offroad` of 0.55 or more take part in cross-country races. The shelves of the dealership (classics, dirt, fast, electric) sort themselves from the same numbers.

To build new bodies, describe them in `car-designs.mjs` and run the builder for that entry. To try out a few cars without touching the game's own file, give it their ids and a file name, `node tools/models/build.mjs <entry> kiri,terco tools/preview/try.glb`, and add `&glb=/tools/preview/try.glb` to the address of the preview page below.

```
node tools/models/build.mjs <entry>
node tools/models/props.mjs <entry>
node tools/models/fair.mjs <entry>
node tools/models/people.mjs <entry>
```

A sheet is a set of curves along the car (`plan`, `deck`, `belt`, `sill`), a `house` with windows, and shapes drawn on the body in side, front, rear and top view. Some options for unusual cars: `open` leaves the wheels in the open on visible suspension arms, `guards` adds mudguards that follow them, `rF` gives the front wheels their own size, `spat` covers the rear wheels, `popups` raises the headlamps, `plates` adds flat fins, `wing` takes one wing or a list, and `top` is the height up to which liveries stretch when something like a tail or a rack sticks out above the body.

The builders make the geometry, bake ambient occlusion, create the detail levels and write meshopt-compressed glTF. With the dev server running, `http://localhost:5180/tools/preview/cars.html` shows the whole roster on one page (`?ids=kiri,terco&cols=2&az=120` for a closer look). Models made in Blender work too, as long as the node names and the vertex attributes match what `src/render/models.js` reads.

The builder also stores where the cabin is (`cab`: front end, rear end and half width in meters). Bodywork in that region turns dark when the player looks out from the driver's seat. The places of the four cameras on the car are worked out from the finished body in `src/render/viewpoints.js`. With a new body, look at first person, dash, hood and bumper once: keys 3 to 6.

## The fairground

With `fairground: true` in the `festival` of `places.js`, `src/world/fair.js` fills the flat ground with a festival. Its class lays out streets and blocks in meters from the middle of the ground: `u` runs along one direction, `v` along the other, and `LOOK.at` says where the middle is and how far it is turned. The tools it uses are in `fairkit.js`: `lane` draws a street and hangs lamps over it, `front` and `row` line up stalls with people waiting in front of them, `tables`, `audience`, `camp`, `lot`, `arena`, `maze` and `scatter` fill an area, `ride` and `gadget` set down something that moves. Without `fairground`, a festival is what stands in its `props`, with `flags` in a ring and `balloons`; that is how the sample entry does it.

The models come from `tools/models/fair.mjs`. `fair-common.mjs` has what every festival needs, `fair-look.mjs` the colors and the names over the doors, and `fair-own.mjs` the things only this one has. `infoOf` in `src/world/fair-info.js` says how big a thing is, from how far away it can be seen, and what it lights up at night.

With the dev server running, `tools/preview/fair.html` shows the models and `tools/preview/world.html` the finished ground. `npm test` checks that every street can be driven from end to end, that there is a way from the parking spot to the road, and that there is a model for everything.

## Name of the game

The series name lives in one place, `src/brand.js`. Change `SERIES` there to rename the game everywhere: window title, menus, logo and photo stamps. `SLUG` is the prefix of the save keys, so changing it hides existing saves. It is also the name of the game on the PeerJS server: only copies with the same `SLUG` find each other's convoys. `HOME` is the address that invitations lead to when a copy has none of its own, and `PEERJS` holds options for PeerJS, such as a server of your own.
