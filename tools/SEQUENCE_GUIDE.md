# How a demo sequence is written

The demo is a 131.37 s timeline that mirrors the reference video cut for cut. Each *sequence* owns a time
slice and is a **pure function of time**: `update(t)` must put every object, the camera and the HUD in the
state they have at absolute time `t` (seconds). No accumulated state, no `dt` – the tooling seeks to arbitrary
times (`window.__seek(t)`) and compares the frame with the same instant of the reference video.

```js
// src/seq/<name>.js
export default { name: 'forest', start: 46.5, end: 90.5, build, update };
// or several consecutive sub-sequences:  export default [a, b, c];
```

- `build(env)` → returns a `THREE.Group` containing everything of the sequence, **including its lights**
  (`lights(root)` from `core/build.js`). Called once at start-up. The group is only visible while the
  sequence is active.
- `update(t, env)` → called every frame while `start <= t < end`.

## env (core/stage.js)

| call | meaning |
| --- | --- |
| `env.cam({ target:[x,z] or [x,y,z], dist, pitch, yaw, fov, roll })` | orbit camera; pitch in degrees above horizon, yaw 0 = screen-up is −Z, screen-right is +X. Typical gameplay shots: `fov 30, pitch 40–48, dist 30` (≈ 8 world units across the 440 px frame; `width ≈ 0.272 × dist`). |
| `env.hud([['coin', 20], ['wood', 400]])` | resource pills top-left, in display order. Names: `coin`, `wood`, `meat`, `gold`. `[]` hides. |
| `env.logo(true/false)` | top-right 奔奔王国 wordmark (default on each frame). |
| `env.alarm(a)` | red danger vignette 0..1 (reset to 0 each frame before update). |
| `env.dim(a, cssColor)` | full-screen colour wash 0..1 (night falling) – also reset each frame. |
| `env.bg(hex)` | clear colour. |

## World conventions

- Y up, ground at y = 0. Screen-up = −Z, screen-right = +X (with yaw 0).
- Unit scale: a fence post is 0.54 wide, posts are 0.52 apart. Bipeds are ≈ 1.35 tall, the mounted king ≈ 1.7
  long. Characters face their local **+Z**; `rotation.y = atan2(dx, dz)` (this is what `walker()` returns).
- Dark outlines come for free from the primitives in `core/build.js`.

## Toolbox

- `core/util.js` – `track(keys)` keyframes (numbers or arrays, optional easing name per key: `lin|smooth|out|in|inout|back`),
  `counter(keys)` (integers for the HUD), `walker(keys)` timed paths → `{x,z,angle,moving,dist}`, `pop(t,t0,dur)`,
  `seg`, `bump`, `smooth`, `easeOut…`, `rng(seed)`, `hash(i,seed)`, `resample`, `arc`, `inPoly`.
- `core/build.js` – primitives `box cyl ball cone rock extrude roof pyramid` (+ `group`, `pivot`), `bake(group)`
  (merge to 2 draw calls – bake every static prop and every rigid body part), `instances(baked, n)` for crowds,
  `decal(tex,w,d)`, `lights(root, opts)` → `{hemi, sun, follow(x,z)}` (call `follow` with the camera target each frame),
  `M(color, opts)` cached materials.
- `core/ground.js` – `water()` (call `.tick(t)`), `groundPlane(color)`, `land(polygon, color)` with `.reveal(a)`,
  `shoals`, `blobShadow`.
- `core/fence.js` – `new Fence(points, {band, closed, sink})`, `.buildOver([[t, frac],…])`, `.times[i]`, `.gone[i]`,
  `.update(t)`, `.shake(i, a)`, `.bandColorAt(i, color)`, `clusterPts`. Colours `BLUE`, `RED`.
- `core/sprites.js` – `bubble(emoji, size)`, `iconBubble`, `label(text, opts)`, `shout('救命!')`, `bang('!!')`, `mark('?')`,
  `padTex`, `fxSprite`, `canvasTex`. Every sprite has `.show(t, tIn, tOut, k)` (pop in / out).
- `core/fx.js` – `burst` (coins exploding, lying, being collected), `stream` (items flying A→B), `pillar` (build flash),
  `dust`, `spark`, `bolt` (projectile), `ring`, `floatUp` (rising “+10” labels), `healthBar`, `coinModel`.
- `models/chars.js` – `king()`, `biped(opts)`, `villager()`, `worker()`, `blueSoldier()`, `redSoldier()`, `crocodile()`,
  `sheep()`, `crowdProto(make)`; all have `.pose({...})`.
- `models/props.js` – `pad(kind, cost, size, currency)`, `tower()`, `stakes()`, `stake()`, `goldRock()`, `plankStack()`,
  `carryStack()`, `coinStacks()`, `house(opts)`, `keep()`, `townHall()`, `cactus()`, `boulder()`, `mesa()`.

`src/seq/croc.js` (0 – 14.8 s) is the reference implementation: read it first.

## Comparing with the reference

```bash
# our frame at t next to the video frame at t, tiled into one sheet
node tools/capture.mjs --ref <video.mp4> --sheet out/x.png --width 380 --per 2 47.0 48.5 50.0 52.0
node tools/capture.mjs --ref <video.mp4> --sheet out/y.png --range 46.5:56:0.5      # default 4 pairs per row, 264 px cells
node tools/dbg.mjs "<js expr evaluated in the page>" <t>                              # console errors + ad-hoc inspection
```

Every capture prints `PAGE ERRORS` if the page logged any – treat those as failures.
