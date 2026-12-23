// Beats 60 to 100: the keyframe learns to fly, everything gathers, and the camera pulls back
import { W, H, CX, CY, TALL, pick, BEAT, TAU, C, CAP, clamp, lerp, inv, mod, hash, E, bez, step, spring, wob, kick, tr, mix, curve, layout, fit, trace, text, square, diamond, ground } from './kit.js'
const sec = (b) => b * BEAT, F = 1500, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, SUN = unit([-.4, .6, .75])
const project = (p) => { const k = F / Math.max(120, F - p[2]); return [CX + p[0] * k, CY - p[1] * k] }

// ---- a keyframe is a square on its corner. Fold it down the middle and it has wings
function bird(ctx, p, f, u0, L0, a1, a2, color, dark, wing = 0) {
  const B = L0 * lerp(1, .72, wing), L = L0 * lerp(1, 1.62, wing)
  const r = unit(cross(f, u0)), u = unit(cross(r, f)), P = (a, b, c) => [p[0] + f[0] * a + r[0] * b + u[0] * c, p[1] + f[1] * a + r[1] * b + u[1] * c, p[2] + f[2] * a + r[2] * b + u[2] * c], nose = project(P(B, 0, 0)), tail = project(P(-B, 0, 0)), out = []
  for (const s of [-1, 1]) {
    const x1 = Math.cos(a1) * L / 2, y1 = Math.sin(a1) * L / 2, x2 = x1 + Math.cos(a2) * L / 2, y2 = y1 + Math.sin(a2) * L / 2, n1 = [u[0] * Math.cos(a1) - s * r[0] * Math.sin(a1), u[1] * Math.cos(a1) - s * r[1] * Math.sin(a1), u[2] * Math.cos(a1) - s * r[2] * Math.sin(a1)], n2 = [u[0] * Math.cos(a2) - s * r[0] * Math.sin(a2), u[1] * Math.cos(a2) - s * r[1] * Math.sin(a2), u[2] * Math.cos(a2) - s * r[2] * Math.sin(a2)]
    const A = project(P(B / 2, s * x1, y1)), Z = project(P(-B / 2, s * x1, y1)), T = project(P(-B * .35 * wing, s * x2, y2)); out.push([Math.abs(dot(n1, SUN)), [nose, A, Z, tail]], [Math.abs(dot(n2, SUN)), [A, T, Z]])
  }
  for (const [l, q] of out) { ctx.fillStyle = dark === null ? color : mix(color, dark, clamp(.95 - l * 1.15) * .62); ctx.beginPath(); q.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill() }
}
const lead = (b) => { const t = b - 62; return TALL ? [285 * Math.sin(t * 1.9) + 25 * Math.sin(t * .6), 540 * Math.sin(t * .95), 330 * Math.sin(t * .95 + .5) - 60] : [610 * Math.sin(t * .95), 235 * Math.sin(t * 1.9) + 30 * Math.sin(t * .6), 330 * Math.sin(t * .95 + .5) - 60] }
const COUNT = pick(760, 1150), TINT = [C.pink, C.ox, C.pink, C.cobalt, C.milk, C.ox]
let goal
function goals(ctx) {                                                               // evenly spread places inside the word
  if (goal) return goal; const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }), o = { size: 640, wg: pick(1, .62), track: pick(0, .03) }; o.wd = fit('ALIVE', pick(1640, 960), o); const high = pick(1, 1.85); x.translate(CX, CY); x.scale(1, high); x.fillStyle = '#fff'; text(x, 'ALIVE', 0, 640 * CAP / 2, { ...o, align: .5 }); const d = x.getImageData(0, 0, W, H).data, P = []; let s = 31
  for (; s > 12; s -= .5) { P.length = 0; let row = 0; for (let y = CY - pick(340, 480); y < CY + pick(340, 480); y += s * .866, row++) for (let q = (row & 1) * s / 2; q < W; q += s) if (d[(Math.round(y) * W + Math.round(q)) * 4] > 128) P.push([q - CX, CY - y, 0]); if (P.length >= COUNT) break }
  const all = P.map((p, i) => [hash(i * 5.1), p]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); all.L = pick(19.5, s * .71); return goal = all
}
function flock(i, b) {
  const h = (k) => hash(i * 3.17 + k * 11.3), lag = .08 + h(1) ** 1.5 * 2.6, open = E.sine(inv(63.6 + h(5) * 1.2, 66 + h(5) * 1.2, b)), p = lead(b - lag * open), R = (90 + 330 * Math.sqrt(h(2))) * open, a = h(3) * TAU + b * (.5 + .5 * h(4)), w = Math.sin(b * .9 + h(6) * TAU) * 60 * open
  return [p[0] + Math.cos(a) * R * pick(1.25, .85) + w, p[1] + Math.sin(a) * R * pick(.72, 1.2) + w * .5, p[2] + Math.sin(a + 1.3) * R]
}
function place(i, b, G) {
  const g = G[i % G.length], d = hash(i * 9.1) * .7, u = step(b, 69.3 + d, 71.1 + d, E.io), t = Math.max(0, b - 73.5 - hash(i * 2.3) * .22), f = u < 1 || b < 69 ? flock(i, b) : null; let p = u <= 0 ? f : u >= 1 ? g : [0, 1, 2].map((k) => lerp(f[k], g[k], u)); if (u > 0 && u < 1) p[2] += Math.sin(Math.PI * u) * 260 * (hash(i) - .3)
  if (t > 0) { const burst = E.out(clamp(t / 1.1)), suck = E.in(inv(74.4, 75.95, b)), an = Math.atan2(g[1], g[0]) + suck * 5.5 + burst * .5, r = lerp(Math.hypot(g[0], g[1]) + burst * (260 + 420 * hash(i * 7.7)), 0, suck); p = [Math.cos(an) * r, Math.sin(an) * r * lerp(1, .9, suck), burst * 500 * (hash(i * 4.3) - .35) * (1 - suck)] }
  return p
}
export function life(ctx, b) {
  ground(ctx, C.butter); const sun = pick(350, 400) * spring(sec(b - 61.6), 1.4, 5) * (1 + .03 * Math.sin(b * TAU / 2)) * (1 - step(b, 74.9, 76, E.in)), sy = CY + pick(420, 640) * (1 - step(b, 61.6, 63.4, E.out)); if (sun > 0) { ctx.fillStyle = C.tomato; ctx.beginPath(); ctx.arc(CX, sy, sun, 0, TAU); ctx.fill() }
  // the first flaps are heavy, then it finds its rhythm
  const flap = (q, i) => { const ph = q * TAU * .8 + i, k = 1; return [Math.sin(ph) * .75 * k + .12, Math.sin(ph - .95) * 1.05 * k + .1] }
  if (b < 63.6) {
    const turn = step(b, 60, 60.55, E.back), L = lerp(121.4 / Math.SQRT2, 150, step(b, 60, 60.6, E.back)) * lerp(1, .74, step(b, 62, 63.4)); if (b < 60.6) { square(ctx, CX, CY, L * Math.SQRT2, { r: TAU / 8 * turn }); return }
    const on = step(b, 60.6, 61), tryy = b < 62 ? 1 : 0, q = tr(b, [[60.6, 0], [61, .95, E.io], [61.35, -.35, E.out], [61.65, 1.05, E.io], [62, -.5, E.out]]), [w1, w2] = flap(b - 62, 0), m = step(b, 61.9, 62.4, E.sine), a1 = lerp(q, w1, m), a2 = lerp(tr(b, [[60.75, 0], [61.15, 1.2, E.io], [61.5, -.6, E.out], [61.8, 1.3, E.io], [62.1, -.7, E.out]]), w2, m)
    const u = step(b, 61.9, 63.6, E.sine), l = lead(b), hop = 60 * Math.max(0, Math.sin((b - 61.05) * TAU * 1.5)) * (b > 61.05 && b < 61.72 ? 1 : 0), p = [l[0] * u, (l[1]) * u + hop, l[2] * u], n = lead(b + .03), v = unit([n[0] - l[0], n[1] - l[1], n[2] - l[2]]), f = unit([v[0] * u, lerp(1, v[1], u), v[2] * u]), up = unit([0, u * .8, 1 - u * .45]); bird(ctx, p, f, up, L, a1, a2, C.pink, C.ox, step(b, 61.6, 62.5)); return
  }
  const G = goals(ctx), n = Math.min(G.length, 1200), all = []
  for (let i = 0; i < n; i++) all.push([i, i ? place(i, b, G) : place(0, b, G)]); all.sort((p, q) => p[1][2] - q[1][2])
  const word = step(b, 70.4, 71.6, E.sine) * (1 - step(b, 73.5, 73.9)), gone = step(b, 75.2, 76, E.in)
  for (const [i, p] of all) {
    const o = place(i, b + .04, G), v = [o[0] - p[0], o[1] - p[1], o[2] - p[2]], sp = Math.hypot(...v), rest = clamp(1 - sp / 6), f = unit([lerp(v[0] / (sp || 1), 0, rest), lerp(v[1] / (sp || 1), 1, rest), lerp(v[2] / (sp || 1), 0, rest)]), up = unit([0, lerp(.75, 0, rest), lerp(.65, 1, rest)]), [a1, a2] = flap(b * (1 + .15 * hash(i * 1.9) * (1 - word)), lerp(hash(i * 6.1) * 5, p[0] * .004 + p[1] * .003, word)), grow = i ? E.out(inv(63.6 + hash(i * 3.17 + 55.9) * 1.2, 64.6 + hash(i * 3.17 + 55.9) * 1.2, b)) : 1, L = lerp(i ? 17 + 19 * hash(i * 8.8) : lerp(111, 34, step(b, 64, 67)), G.L, word) * grow * (1 - gone * .8)
    if (L > .5) bird(ctx, p, f, up, L, lerp(a1, a1 * .75 + .1, word), lerp(a2, a2 * .75, word), i ? (word > 0 && TINT[i % 6] !== C.ox ? mix(TINT[i % 6], i % 9 ? C.ox : C.pink, word) : TINT[i % 6]) : C.pink, i % 6 === 1 || i % 6 === 5 ? C.tomato : C.ox, 1 - word)
  }
}

// ---------------------------------------------------------------- everything at once: a tunnel of keyframes, each with a word around its edge
const RING = [C.butter, C.ox, C.pink, C.tomato, C.cobalt, C.sky], INK = [C.ox, C.pink, C.ox, C.butter, C.sky, C.cobalt], SAY = ['SQUASH', 'STRETCH', 'WEIGHT', 'WAIT', 'FOLLOW', 'RHYTHM', 'DEPTH', 'ALIVE']
const deep = (b) => { let z = 3.9 * step(b, 76, 77, E.out); for (let k = 77; k < 97; k++) z += lerp(.95, 1.25, clamp((k - 77) / 6)) * step(b, k - .1, k + .85, bez(.6, 0, .15, 1)); return z }
export function tunnel(ctx, b) {
  ground(ctx, C.butter); const z = deep(b), Q = 1.7, open = step(b, 75.9, 76.5, E.back)
  for (let k = Math.max(1, Math.floor(z) - 3); k < z + 12; k++) {
    const s = 600 * Q ** (z - k) * open, c = mod(k, 6); if (s < 3) break; const spin = TAU / 8 + .13 * Math.sin(b * .8 - k * .5) + TAU / 4 * E.io(mod((b - 76) / 4 - k * .11, 1)) * (k % 2 ? 1 : -1)
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(spin); ctx.fillStyle = RING[c]; ctx.fillRect(-s / 2, -s / 2, s, s)
    const edge = s * (1 - 1 / Q) / 2, size = edge * .56 / CAP; if (size > 9 && s < 7000) { const w = SAY[mod(k, 8)], o = { size, wg: 1 }; o.wd = fit(w, (s - edge) * .84, o); const L = layout(w, o), sx = Math.min(1.25, (s - edge) * .84 / L.width); ctx.fillStyle = INK[c]
      for (let q = 0; q < 4; q++) { ctx.save(); ctx.rotate(q * TAU / 4); ctx.beginPath(); for (const l of L) trace(ctx, l.g, (px, py) => [-edge / 2 + (l.x + px * l.k - L.width / 2) * sx, -s / 2 + edge / 2 + size * CAP / 2 - py * l.k]); ctx.fill(); ctx.restore() } }
    ctx.restore()
  }
  const beat = 1 + .35 * kick(sec(b - Math.floor(b)), 2.5, 8); diamond(ctx, CX, CY, 54 * beat * step(b, 75.8, 76.2, E.back), C.pink)
}

// ---------------------------------------------------------------- and it all happened between two keyframes
const CV = pick([[150, 905], [1130, 965], [900, 130], [1770, 185]], [[105, 1500], [960, 1600], [120, 700], [975, 800]]), ROAD = [[62, 1490], [235, 1490], [540, 1490], [845, 1490], [995, 1335], [690, 1165], [390, 1165], [85, 1005], [235, 840], [540, 840], [845, 840], [1018, 840]], SPOT = [1, 2, 3, 5, 6, 8, 9, 10], road = TALL && curve(ROAD), on = (t) => { const v = 1 - t; return [0, 1].map((k) => v * v * v * CV[0][k] + 3 * v * v * t * CV[1][k] + 3 * v * t * t * CV[2][k] + t * t * t * CV[3][k]) }
const LUT = (() => { const P = [], S = [0]; for (let i = 0; i <= 400; i++) { P.push(on(i / 400)); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])) } return (q) => { const s = q * S.at(-1); let i = 1; while (i < 400 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return [0, 1].map((k) => lerp(P[i - 1][k], P[i][k], t)) } })()
export const REEL = [], TILE = pick(286, 264), TH = TILE * H / W, T9 = .912
export function finale(ctx, b) {
  ground(ctx, '#2B0513'); const out = step(b, 84.25, 86.6, bez(.7, 0, .12, 1)), z = Math.exp(lerp(Math.log(W / TILE), 0, out)), n = REEL.length, slot = (i) => TALL ? ROAD[SPOT[i]] : LUT(lerp(.085, T9, i / (n - 1))), home = slot(n - 1), m = 1 - 1 / (W / TILE), cam = [lerp(home[0], CX, 1), lerp(home[1], CY, 1)], k = (1 / z - TILE / W) / (1 - TILE / W), cx = lerp(home[0], cam[0], k), cy = lerp(home[1], cam[1], k)
  const pinch = tr(b, [[92.6, 0], [93.1, -.045, E.sine], [94, 1, E.in]]), w = 1 - pinch, W2 = (p) => [CX + (p[0] - CX) * w, CY + (p[1] - CY) * w]
  ctx.save(); ctx.translate(CX, CY); ctx.scale(z, z); ctx.translate(-cx, -cy)
  const L = (TALL ? [ROAD[0], 0, 0, ROAD.at(-1)] : CV).map((p) => p && W2(p)); ctx.strokeStyle = C.pink; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...L[0]); if (TALL) for (let q = 0; q <= road.len; q += 8) ctx.lineTo(...W2(road.at(q))); else ctx.bezierCurveTo(...L[1], ...L[2], ...L[3]); ctx.stroke()
  for (let i = 0; i < n; i++) {
    const [f, up, a, len, lag] = REEL[i], [x, y] = W2(slot(i)), bob = Math.sin(b * 1.2 - i * .7) * 9 * out, s = TILE / W * Math.max(0, w) * (1 + .1 * Math.max(0, Math.sin((b - 86.5) * TAU / 4 - i * .62)) ** 6 * out); if (s < .002) continue
    if (z > 1.02 && (Math.abs(x - cx) - TILE / 2 > CX / z || Math.abs(y - cy) - pick(90, TH / 2 + 10) > CY / z)) continue
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s); ctx.beginPath(); const crop = pick(CY, lerp(CY, CX * 1.1, out)); ctx.rect(-CX, -crop, W, crop * 2); ctx.clip(); ctx.translate(-CX, -CY - pick(0, (up || 0) * out)); f(ctx, i === n - 1 ? 83.99 + Math.max(0, b - 87) : a + mod(b - (lag ?? 84.4), len)); ctx.restore()
  }
  for (const [p, q] of [[L[0], 0], [L[3], 1]]) diamond(ctx, p[0], p[1], 62 * (1 + .35 * kick(sec(b - 86.5 - q * .5), 3, 7) * (b > 86.5 + q * .5 ? 1 : 0)), C.pink)
  ctx.restore()
  const sx0 = pick(150, 98), sy0 = pick(180, 372), gap = pick(96, 106), S = [['Everything', 86], ['happens between', 86.5], ['two keyframes.', 87]]; ctx.fillStyle = C.pink
  S.forEach(([t, at], r) => { const o = { size: pick(92, 100), wd: 82, wg: 1 }; if (b > at) text(ctx, t, sx0, sy0 + r * gap, { ...o, color: C.pink, each: (l, L) => { const h = spring(sec(b - at - l.i * .035), 2, 8), g = step(b, 93 + (l.i % 5) * .05 + r * .04, 93.75 + (l.i % 5) * .05, E.in), X = sx0 + l.x, Y = sy0 + r * gap; return { sy: Math.max(0, h) * (1 - g * .8), sx: 1 - g * .8, dx: (CX - X) * g, dy: (CY - Y) * g, a: g < 1 ? 1 : 0 } } }) })
  if (b > 94) {
    const g = step(b, 94, 94.75, bez(.5, 0, .2, 1)), t = sec(b - 94); diamond(ctx, CX, CY, 62 + 3300 * g, C.pink); const o = { size: pick(560, 420), wg: 1 }; o.wd = fit('Claude', pick(1500, 820), o); const L = layout('Claude', o), x0 = CX - L.width / 2 - pick(45, 32), base = pick(650, 1010), high = pick(1, 1.3)
    ctx.fillStyle = C.ox; for (const l of L) { const d = b - 94.5 - l.i * .11; if (d <= 0) continue; const q = d < .34 ? 0 : .5 * wob(sec(d - .34), 2.7, 6.5), fall = d < .34 ? -pick(1150, 1500) * (1 - (d / .34) ** 2) : 0, cxl = x0 + l.x + l.w / 2; ctx.beginPath(); trace(ctx, l.g, (px, py) => [cxl + (px * l.k - l.w / 2) * (1 + .35 * q), base + fall - py * l.k * high * (1 - q) * (d < .34 ? 1.25 : 1)]); ctx.fill() }
    const d = b - 95.5, x = x0 + L.width + pick(58, 42); if (d > 0) { const u = clamp(d / .5), q = kick(sec(d - .5), 3, 8) * (d > .5 ? 1 : 0); diamond(ctx, lerp(x + 260, x, u), base - pick(43, 33) - 620 * (1 - u * u), pick(86, 66), C.tomato, { r: TAU / 8 + TAU / 4 * (1 - u) }); }
    for (const [say, y, at] of pick([['Design, animation and sound. All of it code.', 800, 0]], [['Design, animation and sound.', 1125, 0], ['All of it code.', 1198, 28]])) text(ctx, say, CX, y, { size: pick(70, 54), wd: 100, wg: .62, align: .5, color: C.ox, each: (l) => { const h = spring(sec(b - 96 - (l.i + at) * .02), 2, 9); return { sy: Math.max(0, h) } } })
  }
}
