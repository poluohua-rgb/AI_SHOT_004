# AI_SHOT_004 – 奔奔王国 replica

A web replica (three.js, plain ES modules, no build step) of the 131-second "奔奔王国" game clip in the
reference video `AI_SHOT_004`. The whole clip is rebuilt as real-time 3D on a 440 × 866 stage – exactly the game
picture of the reference recording – with the same cut points, camera moves, HUD values and events, and it loops
like the original. A free-play mode with the same mechanics (ride out, lay a fence, close the loop to claim land,
rescue villagers, chop wood, build a tower, kill the crocodile) is included.

Three things are intentionally different from the reference video:

1. The "奔奔王国 / 试玩" ad card at the bottom left is removed.
2. The countdown timer that overlapped the picture, and the phone clock/status bar at the top, are removed.
3. The feed caption and the black bar under the game (avatar, follow button, like/share/comment icons) are
   removed. The stage ends where the game picture ends, so nothing is stretched or letterboxed to fill that strip.

## Run

```bash
npm start            # = node server.js, serves http://localhost:8000
```

Any static file server works as well (`python3 -m http.server 8000`); the page has no dependencies to install –
three.js is vendored in `vendor/`. Open `http://localhost:8000` in a desktop or mobile browser.

Useful URL switches: `?clean=1` hides the video-feed chrome, `?t=42` opens paused at 42 s (Space resumes),
`?speed=0.5` changes the playback speed, `?play=1` starts in free play.

## Controls

| Input | Action |
| --- | --- |
| Space | pause / resume the demo |
| ← / → | seek 1 s back / forward (Shift: 5 s) |
| H | show / hide the video-feed chrome |
| P, or drag on the picture | switch to free play (drag = virtual stick, WASD / arrows also work) |
| Esc, or the 返回演示 button | back to the demo |
| any click / key | enables sound (synthesized music and effects) |

## Layout

```
index.html, style.css     stage, HUD, feed chrome
src/main.js               director: timeline clock, sequence switching, input
src/seq/*.js              one module per slice of the clip (croc, rescue, raid, forest, desert, endcard)
src/core/*.js             stage/camera rig, toon materials, fence, ground, sprites, HUD, effects
src/models/*.js           procedural characters, buildings, monsters, props
src/play.js               free-play mode
src/audio.js              WebAudio music and cue-driven effects
tools/                    headless capture / comparison / recording scripts
```

Every sequence is a pure function of the clip time, so any moment can be rendered exactly:

```bash
npm install                                   # only needed for the tools (puppeteer-core + a local Chrome, ffmpeg)
node tools/capture.mjs --out out 12.5 40 88   # screenshots at given times
node tools/capture.mjs --ref reference.mp4 --sheet out/cmp.png 12.5 40 88   # reference | replica contact sheet
node tools/record.mjs --out out/replica.mp4   # frame-exact recording of the full loop
node tools/render-audio.mjs --out out/replica.wav   # the synthesised soundtrack of the loop, to mux into the recording
node tools/playtest.mjs out/play.png          # scripted free-play smoke test
```
