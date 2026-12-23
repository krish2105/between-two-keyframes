# Between two keyframes

A 50-second motion graphics film: one square, one unbroken shot. Every frame and every sound comes from the code in this folder.

[![Twelve moments from the film](docs/wide.jpg)](../../releases/latest)

**[Watch it: the finished videos are in the latest release](../../releases/latest)**, wide (16:9) and vertical (9:16).

| Beats | Scene | File |
|---|---|---|
| 0 to 28.5 | A to B, squash, stretch, weight, wait for it, follow through | `src/one.js` |
| 28.5 to 60 | Folding tiles, rhythm, depth | `src/two.js` |
| 60 to 100 | Alive, the tunnel, between two keyframes | `src/three.js` |

`src/kit.js` holds time, easing, colour and letters. `sound.py` makes the score. Both run on the same clock: 120 beats a minute.

## Make it again

It needs Node 22 or newer, Google Chrome, ffmpeg, and Python with numpy.

    npm install
    node shoot.mjs sheet stills.png 4 .25 8 12 24 60     look at single beats
    node shoot.mjs film part.mp4 2 10 0 3000             all frames, 3840 x 2160, 10 exposures a frame
    python sound.py score.wav .54                        the score, at -14 LUFS

## Two shapes

![Eight moments from the vertical film](docs/vertical.jpg)

The same scenes make both films. `pick(wide, tall)` in `src/kit.js` chooses the measures, so each frame has its own layout, not a crop.

    TALL=1 node shoot.mjs film part.mp4 2 10 0 3000      vertical, 2160 x 3840, 60 frames a second
    TALL=1 FPS=30 node shoot.mjs film part.mp4 2 16 0 1500    vertical for Instagram, 30 frames a second

In the vertical film, words you need to read stay out of the top 270 and bottom 350 pixels (of 1920), where Instagram puts its own text and buttons. STRETCH and RHYTHM fill the frame on purpose.

Made with Claude Code. The typeface is Anybody by Etcetera Type Co, under the SIL Open Font License (`fonts/OFL.txt`).
