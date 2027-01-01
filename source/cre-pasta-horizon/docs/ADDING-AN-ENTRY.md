# Building another game of the series

An entry is a folder of data in `src/series/`. The engine in `src/world`, `src/render`, `src/vehicle`, `src/game` and `src/ui` never mentions a region by name, so a new entry should not need engine changes.

There is a complete small example in `src/series/_template`. It is a 4 km island with two countries, one town, seven roads, one trail, seven events and a champion on each side. Run the game and open `http://localhost:5180/?entry=_template` to drive on it.

Every game of the series so far is a project of its own. To start one, copy this whole folder, change `SERIES`, `SLUG` and `HOME` in `src/brand.js` and the texts in `index.html`, and then follow the steps below.

## Steps

1. Copy `src/series/_template` to a new folder, for example `src/series/my-region`.
2. Edit `region.js`: the land, towns and roads.
3. Work out the roads: `node tools/bake-roads.mjs my-region`. This finds a route over the terrain for every link and writes `roads.baked.js`. It takes from a few seconds to a few minutes, depending on the size.
4. Edit `places.js`: the fair, landmarks, stands and title picture.
5. Place the small things: `node tools/bake-places.mjs my-region`. This finds level, dry spots for landmarks, boards, food stands, farms and hidden cars and writes `places.baked.js`. Run it again after every road bake.
6. Edit `events.js`, `people.js`, `story.js`, `index.js` and whatever else should differ.
7. Register the entry in two places:
   - `src/series/regions.js`: import `region.js`, `roads.baked.js` and `places.baked.js`, and add one line to `REGIONS`. The background worker that builds the world reads this.
   - `src/series/index.js`: add a line with a `load` function to `ENTRIES` and set `status` to `'ready'`.
8. Open `?entry=my-region`. To make it the entry that starts by default, change the default in `loadEntry`.
9. Add the entry to `ENTRIES` in `tools/test/story.test.mjs` and `EVENTS` in `tools/test/world.test.mjs`, and run `npm test`. The tests check every registered region: no ground above a road, no trees on a trail, a valid course for every event, that the story can be finished in any order it allows, and that everything in it can be reached by road.

Each entry keeps its own save (`cre-pasta-horizon.<entry id>` in localStorage). Settings are shared by all entries.

## The files

| File                                 | What it holds                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.js`                           | Gathers the files below, plus the start position, starting credits, starter cars, traffic mix and the route of the benchmark. Optional: `convoy: { words: ['basil', …] }`, the words for convoy codes, three to ten plain lowercase letters each. `news: { title, text }` is told once to players who come back with an older save; raise `TIPS` in `src/game/store.js` when there is something new to say |
| `region.js`                          | The border, biomes, terrain features, lakes, rivers, towns, road graph, trails, avenues of trees                                                                                                                                                                                                                                                                                                           |
| `roads.baked.js`                     | Written by `tools/bake-roads.mjs`. Do not edit                                                                                                                                                                                                                                                                                                                                                             |
| `places.js`                          | Title picture, what differs between the two sides, fair, landmarks, town squares, boats, cable car, hidden cars, shop signs                                                                                                                                                                                                                                                                                |
| `places.baked.js`                    | Written by `tools/bake-places.mjs`. Do not edit                                                                                                                                                                                                                                                                                                                                                            |
| `cars.js`                            | Car roster with prices, colors, engine sounds and physics numbers                                                                                                                                                                                                                                                                                                                                          |
| `car-designs*.mjs`, `car-shapes.mjs` | Blueprints for the car bodies and small helpers for drawing them. Read by the model builder only, never by the game                                                                                                                                                                                                                                                                                        |
| `events.js`                          | Races and challenges                                                                                                                                                                                                                                                                                                                                                                                       |
| `story.js` or `story` in `index.js`  | Pages, their order, the snow line, all texts around the last race                                                                                                                                                                                                                                                                                                                                          |
| `calendar.js`                        | Optional. Names of the time slots and a theme for each weekday: which events it prefers, at what hour, in what weather, and in which country                                                                                                                                                                                                                                                               |
| `music.js`                           | Radio stations, race music and menu music                                                                                                                                                                                                                                                                                                                                                                  |
| `palette.js`                         | Sky colors by sun height, weather recipes, how likely each weather is where, water, dust                                                                                                                                                                                                                                                                                                                   |
| `people.js`                          | Champions, the last opponent, rivals, market sellers, radio host lines                                                                                                                                                                                                                                                                                                                                     |
| `assets/*.glb`                       | Built models                                                                                                                                                                                                                                                                                                                                                                                               |

The template borrows cars, models, music and people from the Noodle Line. A real entry can do the same at first and replace them one by one.

## Coordinates and units

Meters, with `+x` east and `+z` south. The middle of the map is `0, 0`. Angles in `places.js` are degrees; `rot` in a town is radians. A yaw of 0 faces `+z`.

The altimeter and the map do not have to show the height in the world. `altitude: { y0, base, scale }` in `region.js` turns one into the other: height `y0` reads as `base` meters, and every meter above it counts `scale` times. The Noodle Line is squeezed that way, because nobody wants to drive uphill for an hour.

## region.js

- `size`: width of the playable square. Use a power of two (4096, 8192).
- `border`: optional. `west` and `east` are the ids of the two sides, `pts` the line between them from north to south, `islands` round bits of one country inside the other. The line may wander as much as it likes. Everything that differs between the countries asks `borderOf(region).side(x, z)`.
- `coast`: outline of the land as a list of points, for a region with a sea at `y = 0`. `cliffs` marks where the shore is steep. Leave both out for a region without one.
- `biomes`: the first one is the default and covers whatever the others leave. The rest have `areas`: ellipses with soft edges, or bands from east to west. `country` keeps a biome on its own side of the border. Each biome has a `relief` recipe (`swell`, `ridges`, `garrigue`, `crete`, `terrace` and so on, see `src/world/terrain.js`), ground tints and a plant mix. Plants whose names end in `Row` stand in fields. Plant names are the keys of `PLANTS` in `src/world/scatter.js`.
- `features`: shaped ground. `flat` levels a pad (the fair needs one; towns get theirs by themselves), `lake` digs one and fills it, or freezes it with `frozen: true`, so that trails may cross. The others are listed in `src/world/terrain.js`.
- `towns`: street grids given by center lines in town coordinates. `kind` picks the style of the houses: `riviera`, `provence`, `alpage`, `split` (one style on each side of the border), `borgo`, `porto` or `lago`. `gates` are the points where country roads connect; a gate `s` of town `practice` becomes road node `practice.s`.
- `nodes` and `links`: the road graph. Each link is `[from, to, class, name]` and the class is `highway`, `road`, `dirt`, `rail` or `runway`. A fifth part, `{ via: [[x, z], …] }`, leads the road past certain points.
- `trails`: off-road routes for cross-country events. The planner finds its own way over the ground from point to point. A point written as `[x, z, 'straight']` is reached in a straight line, for places where the way has to be exact, such as a hairpin or a gap under a bridge. `npm test` checks every route for kinks, steep steps, walls and things in the way.
- `avenues`: rows of trees along a road, `{ link: [from, to], id: 'plane', gap: 14, off: 2 }`.
- `treeline`: height above which nothing grows but rock and grass.

## places.js

`kit` says what stands on which side of the border: the stand (`stand`) and the name of its dish (`dish`), flag color, tables, church, warning boards, farmhouses and the welcome sign. A region without a border has a single kit called `any`.

`landmarks` are the places to find. Each one has an `id`, a `name`, a `note` and `props`, and says where it stands in one of four ways:

- `x`, `z`: a point on the map.
- `town` and `spot`: the middle of a block of that kind in a town.
- `at` and `off`: beside a road node. The place moves a little by itself until it is level and clear of the road.
- `along: [from, to, meters]`: astride a road, for things one drives through.

## The story

A story is a recipe with a page per town. `sides` names the two halves, `chapters` holds the pages, the last race and whatever comes after it. Their number is up to you.

- A chapter has an `id`, and opens when every chapter in `after` has been won. An empty list means that it is open from the start, so two such chapters are two ways to begin.
- `kind: 'final'` marks the last race, `kind: 'after'` the events behind it. All other chapters are pages: they belong to a `side`, have a `town`, the title of the `page` and its text (`recipe`).
- Every page needs a champion in `people.js` with the same `chapter`, and a `duel` event with `champ` set to their id.
- `need` is the number of podiums around a town before its champion wants to race.
- `snow` lists the height of the snow line after 0, 1, 2 … pages. It should only go down.
- `finale` is the id of the last race. `words`, `intro` and `ending` are the texts around it.
- `seasons` are the snow lines players can choose from afterwards.
- `finds` in `places.js` are hidden cars: the house, a point to look near, the chapter in which people start talking, what they say, and what is found.

## events.js

| Field             | Meaning                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chapter`         | The id of the chapter it opens with                                                                                                                                                                           |
| `type`            | `circuit`, `sprint`, `street`, `cross` (off-road), `clock` (timed checkpoints), `climb` (alone against posted times), `versus` (against a machine) or `duel` (against a champion)                             |
| `route` / `trail` | Road nodes in order, or the name of a trail                                                                                                                                                                   |
| `closed`, `laps`  | For circuits                                                                                                                                                                                                  |
| `tier`            | 1 to 4, shown as chilies. Tier 4 is for finals and never appears in the daily calendar                                                                                                                        |
| `hour`, `weather` | Time of day, and optionally fixed weather                                                                                                                                                                     |
| `dirt`            | A route over unpaved roads: rivals bring cars that like it                                                                                                                                                    |
| `heat`            | Suggested performance index. Rivals bring cars near the player's; the player may bring anything                                                                                                               |
| `ref`             | Seconds a good driver needs in a car of that index. Medal times and target times follow from it. To measure it, start the event, type `__game.autopilot()` in the browser console, wait, and add five percent |
| `gates`           | Number of checkpoints for `clock` events                                                                                                                                                                      |
| `machine`, `goal` | For `versus`: the id of something in `machines` in `places.js`, and what the player has to do, in a few words                                                                                                 |
| `pay`             | Credits for first place                                                                                                                                                                                       |

The calendar picks three events a day from the chapters that are open, always at least one that is easy. Without a `calendar.js` every day is an open day.

## Cars

A car in `cars.js` points at a node in `cars.glb` with `model`. Its `phys` block holds weight, power, drive, gears, wheelbase, grip and so on. The performance index, the shop bars and the rivals all use the same physics model, so there are no separate display numbers to keep in step.

- `engine` names a sound in `src/audio/engine-synth.js`: `twin`, `triple`, `four`, `five`, `boxer`, `boxer6`, `six`, `v8`, `v8t` (flat-plane), `v8s` (supercharged), `v10`, `v12`, `diesel` or `ev`.
- `look` is optional: the finish, stripes or flames the car wears when it is new, for example `look: { pattern: 'flames', c1: '#f2cf3c', c2: '#fbfbf7' }`. The names are those of the paint shop in `src/game/liveries.js`.
- `rare: true` keeps a car out of the dealership and out of the hands of rivals. `found` names the hiding place where it waits, `prize` with the id of an event gives it to whoever wins that event for the first time.
- `calm: true` is for vans and other vehicles that nobody would take to a circuit; rivals leave them at home.
- Cars with `offroad` of 0.55 or more take part in cross-country races. The shelves of the dealership sort themselves from the same numbers.

To build new bodies, describe them in `car-designs.mjs` and run the builder for that entry. To try out a few cars without touching the game's own file, give it their ids and a file name, `node tools/models/build.mjs <entry> crouton,capretta tools/preview/try.glb`, and add `&glb=/tools/preview/try.glb` to the address of the preview page below.

```
node tools/models/build.mjs <entry>
node tools/models/props.mjs <entry>
node tools/models/fair.mjs <entry>
node tools/models/people.mjs <entry>
```

A sheet is a set of curves along the car (`plan`, `deck`, `belt`, `sill`), a `house` with windows, and shapes drawn on the body in side, front, rear and top view. Some options for unusual cars: `open` leaves the wheels in the open on visible suspension arms, `guards` adds mudguards that follow them, `rF` gives the front wheels their own size, `spat` covers the rear wheels, `popups` raises the headlamps, `plates` adds flat fins, `wing` takes one wing or a list, and `top` is the height up to which liveries stretch when something like a tail or a rack sticks out above the body.

The builders make the geometry, bake ambient occlusion, create the detail levels and write meshopt-compressed glTF. With the dev server running, `http://localhost:5180/tools/preview/cars.html` shows the whole roster on one page (`?ids=crouton,capretta&cols=2&az=120` for a closer look). Models made in Blender work too, as long as the node names and the vertex attributes match what `src/render/models.js` reads.

The builder also stores where the cabin is (`cab`: front end, rear end and half width in meters). Bodywork in that region turns dark when the player looks out from the driver's seat. The places of the four cameras on the car are worked out from the finished body in `src/render/viewpoints.js`. With a new body, look at first person, dash, hood and bumper once: keys 3 to 6.

## The fairground

With `fairground: true` in the `festival` of `places.js`, `src/world/fair.js` fills the flat ground with a festival. Its class lays out streets and blocks in meters from the middle of the ground: `u` runs along one direction, `v` along the other, and `LOOK.at` says where the middle is and how far it is turned. The tools it uses are in `fairkit.js`: `lane` draws a street and hangs lamps over it, `front` and `row` line up stalls with people waiting in front of them, `tables`, `audience`, `camp`, `lot`, `arena`, `maze` and `scatter` fill an area, `ride` and `gadget` set down something that moves. Without `fairground`, a festival is what stands in its `props`, with `flags` in a ring and `balloons`; that is how the sample entry does it.

The models come from `tools/models/fair.mjs`. `fair-common.mjs` has what every festival needs, `fair-look.mjs` the colors and the names over the doors, and `fair-own.mjs` the things only this one has. `infoOf` in `src/world/fair-info.js` says how big a thing is, from how far away it can be seen, and what it lights up at night.

With the dev server running, `tools/preview/fair.html` shows the models and `tools/preview/world.html` the finished ground. `npm test` checks that every street can be driven from end to end, that there is a way from the parking spot to the road, and that there is a model for everything.

## Keep it original

Everything in this game was made for it, and the series only works if that stays true: no real car makers, badges or car shapes, no real towns or landmarks, no characters, logos, music, maps or menus from other games. Third-party code, fonts and models need a license that allows this use and a line in `CREDITS.md` and `LICENSES.md`.

## Name of the game

The series name lives in one place, `src/brand.js`. Change `SERIES` there to rename the game everywhere: window title, menus, logo and photo stamps. `SLUG` is the prefix of the save keys, so changing it hides existing saves. It is also the name of the game on the PeerJS server: only copies with the same `SLUG` find each other's convoys. `HOME` is the address that invitations lead to when a copy has none of its own, and `PEERJS` holds options for PeerJS, such as a server of your own.
