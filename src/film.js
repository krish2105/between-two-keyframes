import { BEAT, W, H, ground, C } from './kit.js'
import * as one from './one.js'
import * as two from './two.js'
import * as end from './three.js'
export const SCENES = [[0, 'ab', one.ab], [8, 'squash', one.squash], [16, 'weight', one.weight], [20, 'wait', one.wait], [24, 'follow', one.follow], [28.5, 'pattern', two.pattern], [42.6, 'depth', two.depth], [60, 'life', end.life], [76, 'tunnel', end.tunnel], [84, 'finale', end.finale]]
// the last scene shows the earlier ones again, all running: [scene, how far the tall film moves its window, first beat, how many beats]
end.REEL.push([one.squash, -50, 8, 6.4], [one.weight, '', 16.4, 3.1], [one.wait, -92, 20.4, 3.55], [one.follow, -50, 24, 4.4], [two.pattern, '', 33, 8], [two.depth, '', 44, 13.5], [end.life, '', 62.5, 11], [end.tunnel, '', 76.6, 7.4, 87])
export function draw(ctx, t) { const b = Math.max(0, t / BEAT); let s = SCENES[0]; for (const q of SCENES) if (b >= q[0]) s = q; ctx.save(); s[2](ctx, b); ctx.restore() }
