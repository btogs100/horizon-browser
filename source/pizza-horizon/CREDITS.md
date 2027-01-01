# Credits

Pizza Horizon .1 is an original game. The cars, their makers, Timber County, its towns, roads, mountains and landmarks, the characters, shops and sponsors are invented. The state of Colorado is real, and much bigger. Any likeness to a real car, brand, person or place is unintended.

## Third-party assets

| Asset                                             | Author                                              | Source                                                                                                       | License      | Changes                 |
| ------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------ | ----------------------- |
| three.js 0.188.0                                  | three.js authors                                    | https://github.com/mrdoob/three.js                                                                           | MIT          | None                    |
| meshoptimizer 1.3.0, WebAssembly decoder          | Arseny Kapoulkine                                   | https://github.com/zeux/meshoptimizer                                                                        | MIT          | None                    |
| meshoptimizer 1.3.0, JavaScript reference decoder | Jasper St. Pierre                                   | https://github.com/zeux/meshoptimizer                                                                        | MIT          | Copied to `src/vendor/` |
| Alfa Slab One (typeface)                          | JM Solé, The Alfa Slab One Project Authors          | https://www.npmjs.com/package/@fontsource/alfa-slab-one                                                      | SIL OFL 1.1  | None                    |
| National Park (typeface)                          | The National Park Project Authors                   | https://github.com/benhoepner/National-Park, through https://www.npmjs.com/package/@fontsource/national-park | SIL OFL 1.1  | None                    |
| PeerJS 1.5.5                                      | Michelle Bu, Eric Zhang and the PeerJS contributors | https://github.com/peers/peerjs                                                                              | MIT          | None                    |
| webrtc-adapter 9.0.6, part of PeerJS              | The WebRTC and adapter.js project authors           | https://github.com/webrtcHacks/adapter                                                                       | BSD 3-Clause | None                    |
| sdp 3.2.3, part of PeerJS                         | Philipp Hancke                                      | https://github.com/otalk/sdp                                                                                 | MIT          | None                    |
| peerjs-js-binarypack 2.1.0, part of PeerJS        | Eric Zhang                                          | https://github.com/peers/js-binarypack                                                                       | MIT          | None                    |
| MessagePack 2.8.0, part of PeerJS                 | The MessagePack Community                           | https://github.com/msgpack/msgpack-javascript                                                                | ISC          | None                    |
| EventEmitter3 4.0.7, part of PeerJS               | Arnout Kazemier                                     | https://github.com/primus/eventemitter3                                                                      | MIT          | None                    |

No 3D models, textures, pictures, recordings or music tracks were downloaded.

## Made for this game

| Asset                                                                             | How it was made                                                                                                                             |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 30 car bodies, wheels and traffic vehicles (`cars.glb`)                           | Geometry code in `tools/models/car.mjs` and `extras.mjs`, shaped by `car-designs.mjs` and `car-designs-more.mjs`                            |
| Landmarks, stands, the train, the gondola and roadside props (`props.glb`)        | Geometry code in `tools/models/props.mjs`                                                                                                   |
| Rides, stages, stalls, animals and everything else on the fairground (`fair.glb`) | Geometry code in `tools/models/fair.mjs` and the files named `fair-*.mjs` next to it                                                        |
| People, driver and steering wheel (`people.glb`)                                  | Geometry code in `tools/models/people.mjs`                                                                                                  |
| Terrain, snow, roads, rails, towns and plants                                     | Generated in the browser from the data in `src/series/timber-county/`                                                                       |
| Ground, wall, road, water and sky textures                                        | Generated by shaders and small painting routines in `src/render/`                                                                           |
| Liveries, stickers, icons, logo, maps, portraits and menu art                     | Drawn in code (`src/game/liveries.js`, `src/ui/icons.js`, `src/ui/logo.js`, `src/ui/map.js`, `src/ui/scenery.js`, `src/render/showroom.js`) |
| Music: four radio stations, race and menu music                                   | Written and played by the sequencer in `src/audio/music.js`                                                                                 |
| Engines, tires, wind, snow, the train, crashes and interface sounds               | Synthesized in `src/audio/`                                                                                                                 |

## Software used to build it

Vite, vite-plugin-singlefile, glTF Transform, three-mesh-bvh and Prettier. None of them ends up in the built game. License details are in `LICENSES.md`.
