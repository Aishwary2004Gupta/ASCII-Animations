# Volcano Descent

A browser based Three.js downhill escape across a 3.6 km volcanic island. The route moves from a crater rim over a black ash slope, a lava river, a pale dead forest, a turquoise lava tube and an abandoned village, then ends with a jump to a rescue ship.

The playable vehicle is the rusty rocket mobile model in `public/rocket-mobile.glb`. The former Elise model remains at `public/car.glb`, but the active game does not load it. The earlier racing modules are also retained as project files; `index.html` starts `src/volcano.js`.

## Run

Install Node.js 18 or newer, then double click `start.bat` or run:

```sh
npm install
npm run dev
```

## Controls

- A / D or Left / Right: steer
- W / Up: thrust
- S / Down: brake
- Space: jump
- Shift: rocket boost
- R: restart
- P: pause
- M: mute the synthesized engine tone
- Gamepad: left stick or D-pad, triggers for thrust and brake, face buttons for jump and boost
- Touch screens: on-screen steering and action buttons

The slope and scenery are generated locally in Three.js, with repeated rocks and trees drawn as instanced meshes. After the first load, the game uses only bundled files.

## Rocket model credit

“Rusty Spaceship - Orange” by Sousinho, distributed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Source: [Sketchfab model page](https://sketchfab.com/3d-models/rusty-spaceship-orange-18541ebed6ce44a9923f9b8dc30d87f5). The model file was provided by the user through the requested CDN URL and is bundled locally as `public/rocket-mobile.glb`.
