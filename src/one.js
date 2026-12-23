// Beats 0 to 28.5: A to B, squash, stretch, weight, wait for it, follow through
import { W, H, CX, CY, TALL, pick, BEAT, TAU, C, CAP, clamp, lerp, inv, hash, E, bez, step, spring, wob, kick, tr, mix, glyph, trace, layout, fit, text, spans, square, diamond, ground, curve } from './kit.js'
const sec = (b) => b * BEAT, FLOOR = pick(900, 1400)

// ---------------------------------------------------------------- A to B
const A = pick([360, 760], [210, 880]), Z = pick([1560, 760], [870, 880]), BACK = pick(130, 100), FOOT = A[1] - 48, LAUNCH = 7.2, handle = (b) => tr(b, [[4.3, 0], [5.3, 1, E.back], [6.1, 1], [6.5, 0, E.io]]) + .045 * Math.sin((b - 5.2) * 6) * step(b, 5.2, 5.5) * (1 - step(b, 5.9, 6.1))
function abHero(b) {
  if (b < 3.05) return { x: lerp(A[0], Z[0], inv(.25, 3, b)) }
  if (b < 6.3) { const eager = step(b, 4.9, 5.4) * (1 - step(b, 6.1, 6.3)) * Math.sin((b - 4.9) * TAU * 1.5); return { x: lerp(Z[0], A[0], step(b, 3.1, 3.75)), sk: -.35 * Math.sin(Math.PI * inv(3.1, 3.75, b)) + .1 * eager, sx: 1 - .07 * eager, sy: 1 + .1 * eager } }
  const w = step(b, 6.3, 7.1, E.soft), n = Math.sin(b * 41) * 3 * w * w; return { x: A[0] - BACK * w + n, sx: 1 + .5 * w, sy: 1 - .45 * w, sk: .5 * w }
}
function abPanel(ctx, b, col) {
  ground(ctx, col.bg); const p = handle(b), lift = tr(b, [[3.9, 0], [4.7, 1, E.back], [6.1, 1], [6.45, 0, E.in]]), z = [Z[0], Z[1] - pick(480, 560) * lift + wob(sec(b - 6.45), 5, 6) * 40]
  const c1 = [A[0] + pick(640, 360) * p, A[1] + 30 * p], c2 = [z[0] - pick(700, 380) * p, z[1] - 130 * p], hum = wob(sec(b - 6.45), 7, 5) * 110
  ctx.lineCap = 'round'; ctx.strokeStyle = col.line; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(...A)
  if (p < .001 && !lift) ctx.quadraticCurveTo((A[0] + z[0]) / 2, A[1] + hum, ...z); else if (p > .001) ctx.bezierCurveTo(...c1, ...c2, ...z); else ctx.lineTo(...z)
  ctx.stroke()
  if (p > .01) { ctx.lineWidth = 4; for (const [o, c] of [[A, c1], [z, c2]]) { ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(...c); ctx.stroke(); ctx.fillStyle = col.line; ctx.beginPath(); ctx.arc(...c, 17 * clamp(p * 2), 0, TAU); ctx.fill(); ctx.fillStyle = col.bg; ctx.beginPath(); ctx.arc(...c, 9 * clamp(p * 2), 0, TAU); ctx.fill() } }
  for (const [q, at] of [[A, 0], [z, 3]]) diamond(ctx, q[0], q[1], 34 * (1 + .5 * kick(sec(b - at), 4, 9) * (b > at && at ? 1 : 0)), col.line)
  const out = step(b, 3.3, 3.8, E.in), ROWS = pick([['Now with feeling.', 985, 840, 175, 1230]], [['Now with', 1112, 950, 192, 770], ['feeling.', 1302, 1142, 230, 770]]), size = pick(150, 190); let count = 0
  for (const [say, y, top, high, width] of ROWS) { ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, high); ctx.clip(); const before = count; count += say.length
  if (b < 3.9 && !before) text(ctx, 'A to B.', A[0] - 10, y + pick(180, 210) * out, { size, wg: .12, color: col.word })
  if (b > 3.8) { const heat = tr(b, [[4.2, .08], [5.6, 1, E.io]]); text(ctx, say, A[0] - 10, y, { size, wg: heat, wd: fit(say, width, { size, wg: heat }), color: col.word, each: (l) => { const s = spring(sec(b - 3.85 - (l.i + before) * .045), 2.2, 9), g = step(b, LAUNCH + .05, LAUNCH + .5, E.in); return { dy: pick(190, 240) * (1 - s), sk: -.5 * g, dx: 260 * g } } }) }
  ctx.restore() }
}
export function ab(ctx, b) {
  const pan = tr(b, [[LAUNCH, 0], [8.05, W, bez(.5, 0, .2, 1)]])
  ctx.save(); ctx.translate(-pan, 0); if (pan < W) {
    abPanel(ctx, b, { bg: C.grey, line: C.slate, word: C.ink }); const h = abHero(b), r = tr(b, [[4.55, 0], [5.7, 2100, bez(.5, 0, .3, 1)]]), put = (c) => { if (b < LAUNCH) square(ctx, h.x, FOOT, 130, { ...h, color: c, foot: true }) }
    put(C.slate); if (r > 0) { ctx.save(); ctx.beginPath(); ctx.arc(A[0] + pick(640, 360) * handle(b), A[1] + 30 * handle(b), r, 0, TAU); ctx.clip(); abPanel(ctx, b, { bg: C.tomato, line: C.ox, word: C.ox }); put(C.pink); ctx.restore() }
  }
  if (b >= LAUNCH) { ctx.translate(W, 0); ctx.fillStyle = C.tomato; ctx.fillRect(-4, -2, W + 8, H + 4); squashWord(ctx, b); ctx.translate(-W, 0)
    const u = inv(LAUNCH, 8, b), from = A[0] - BACK, x = lerp(from, W + CX, u), top = FLOOR - HIGH, y = lerp(FOOT, top, u) - 4 * 250 * u * (1 - u), vy = (top - FOOT - 1000 * (1 - 2 * u)) / (W + CX - from); square(ctx, x, y - 65, 130, { r: Math.atan(vy), sx: 1 + .7 * Math.sin(Math.PI * clamp(u * 1.1)), sy: 1 - .3 * Math.sin(Math.PI * clamp(u * 1.1)) }) }
  ctx.restore()
}

// ---------------------------------------------------------------- squash and stretch
const H0 = pick(520, 412), SQ = pick(['SQUASH'], ['SQU', 'ASH']), GAP = 96, HIGH = H0 * SQ.length + GAP * (SQ.length - 1), HITS = [[8, -1, .55], [8.5, 0, .5], [9, 1, .5], [9.5, 2, .5], [10, pick(3, 1), .5], [10.5, pick(4, 0), .5], [11, pick(5, 1), .6]], SLAM = 12, UP = 12.55
function boxes(b) {                                                                 // every letter is a soft body: pressed down it spreads, and its neighbours make room
  const slam = tr(b, [[SLAM, 0], [SLAM + .14, 1, E.q2o]]), rows = SQ.map((word, r) => {
  const q = [...word].map((c, i) => HITS.reduce((s, [t, n, a]) => s + (n < 0 || n === i ? a : Math.abs(n - i) === 1 ? a * -.12 : 0) * (r ? .8 : 1) * wob(sec(b - t) - r * .045, 2.7, 7) / .56, 0))
  const nat = [...word].map((c) => glyph(c, 100, 1).a), w = nat.map((a, i) => a * Math.max(.4, 1 + 1.15 * q[i])), sum = w.reduce((x, y) => x + y), full = lerp(pick(1660, 950), pick(1980, 1140), slam) + 60 * q.reduce((x, y) => x + y) / word.length; let x = CX - full / 2
  return w.map((v, i) => { const o = { c: word[i], x, base: FLOOR, w: v / sum * full, h: lerp(H0 * Math.max(.12, 1 - q[i]), 26 + 8 * kick(sec(b - SLAM - .1), 6, 9), slam) }; x += o.w; return o }) })
  if (rows[1]) rows[0].forEach((o, i) => o.base = FLOOR - rows[1][i].h - GAP * (1 - slam))
  return rows.flat()
}
const solo = (c, k, width) => { let lo = 50, hi = 150; for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; glyph(c, m, 1).a * k < width ? lo = m : hi = m } return (lo + hi) / 2 }
function squashWord(ctx, b) {
  ctx.fillStyle = C.ox; const k = H0 / 1350
  for (const o of boxes(b)) { const g = glyph(o.c, solo(o.c, k, o.w - 4), 1), sx = o.w / (g.a * k), sy = o.h / H0; ctx.beginPath(); trace(ctx, g, (x, y) => [o.x + x * k * sx, o.base - y * k * sy]); ctx.fill() }
}
const topAt = (b, x) => { const B = boxes(b).slice(0, SQ[0].length); let y = B[0].base - B[0].h; for (const o of B) if (x >= o.x) y = o.base - o.h; return y }, mid = (b, i) => { if (i < 0) return CX; const o = boxes(b)[i]; return o.x + o.w / 2 }
function hopper(b) {
  const L = [...HITS.map(([t, i]) => [t, i]), [SLAM, -1]]; let n = 0; while (n < L.length - 1 && b >= L[n + 1][0]) n++
  const [t0, i0] = L[n], x0 = mid(t0, i0); if (n === L.length - 1) { const s = tr(b, [[SLAM, 0], [SLAM + .14, 1, E.q2o]]); return { x: CX, y: topAt(b, CX), sx: lerp(1.5, pick(5.2, 4.4), s), sy: lerp(1.2, .2, s), s: 170 } }
  const [t1, i1] = L[n + 1], stay = .15, x1 = mid(t1, i1), big = n === L.length - 2; if (b < t0 + stay) { const k = Math.sin(Math.PI * inv(t0, t0 + stay, b)); return { x: x0, y: topAt(b, x0), sx: 1 + .55 * k, sy: 1 - .42 * k, s: 130 } }
  const u = inv(t0 + stay, t1, b), y0 = topAt(t0 + stay, x0), y1 = topAt(t1, x1), hh = big ? 330 : 190, v = Math.abs(1 - 2 * u), s = big ? lerp(130, 170, E.back(inv(.2, .7, u))) : 130
  return { x: lerp(x0, x1, u), y: lerp(y0, y1, u) - 4 * hh * u * (1 - u), sx: 1 - .22 * v, sy: 1 + .32 * v, r: (big ? TAU / 2 : TAU / 4) * E.io(u) * (x1 >= x0 ? 1 : -1), s }
}
const ST = 'STRETCH', stK = pick(1790, 970) / layout(ST, { size: 2000, wd: 56, wg: 1 }).width, stCap = 1350 * stK
export function tall(ctx, l, x, top, bot, split = .5, k = stK) {                                    // makes a letter taller without fattening its strokes: only the stems grow
  const h = bot - top, cap = 1350 * k, f = h < cap ? h / cap : 1, ex = Math.max(0, h - cap), a = 378, c = 567, d = 783, e = 972
  ctx.beginPath(); trace(ctx, l.g, (px, py) => { const y = py * k * f + ex * (split * inv(a, c, py) + (1 - split) * inv(d, e, py)); return [x + px * k, bot - y] }); ctx.fill()
}
export function squash(ctx, b) {
  ground(ctx, C.tomato)
  if (b < UP) { squashWord(ctx, b); const h = hopper(b); square(ctx, h.x, h.y - (h.r ? h.s / 2 : 0), h.s, { ...h, foot: !h.r }); return }
  const L = layout(ST, { size: 2000 * stK, wd: 56, wg: 1 }), x0 = CX - L.width / 2, rise = spring(sec(b - UP), 1.9, 6.5), t = sec(b - UP), cam = tr(b, [[15.08, 0], [16.05, -5200, bez(.6, 0, .35, 1)]]), go = tr(b, [[14.75, 0], [15.36, 9500, bez(.6, 0, .8, .35)]])
  if (t < .5) square(ctx, CX, FLOOR - 30 - 5200 * t * (1 - t * .4), 170, { sx: .72, sy: 1.6, r: 0 })
  ctx.save(); ctx.translate(0, -cam); ctx.fillStyle = C.ox; let mids = 0
  for (const l of L) {
    const odd = l.i % 2, d = l.i * .03, one = (z) => spring(sec(b - z - d), 1.7, 7), pull = (on) => pick(500, 760) * (on ? one(13.5) - one(14) : one(14) - one(14.6))
    const bot = lerp(FLOOR, pick(1035, 1780), clamp(rise)) - pull(!odd), top = Math.min(lerp(FLOOR - 26, pick(45, 130), spring(sec(b - UP - Math.abs(l.i - 3) * .025), 1.9, 6.5)) + pull(!!odd), bot - 24) - go
    tall(ctx, l, x0 + l.x, top, bot, go > 0 ? lerp(.5, .04, inv(0, 900, go)) : .5); mids = Math.min(mids || 1e9, bot - stCap * .5)
  }
  const wide = step(b, 15.38, 15.97, E.io)
  if (go > 0 && wide > 0) { const S = spans(L, 900).map(([p, q]) => [x0 + p, x0 + q]); S.forEach(([p, q], i) => { const lo = i ? (S[i - 1][1] + p) / 2 : -10, hi = i < S.length - 1 ? (q + S[i + 1][0]) / 2 : W + 10, l = lerp(p, lo - 1, wide), r = lerp(q, hi + 1, wide); ctx.fillRect(l, cam - 20, r - l, Math.max(0, mids - 200 - cam + 20)) }) }
  ctx.restore(); if (b > 15.55) weight(ctx, b, true)
}

// ---------------------------------------------------------------- weight
const WE = 'WEIGHT', LAND = [17, 18, 19], SNAP = 19.5, BASE = pick(760, 1180), WS = pick(470, 450), YS = pick(1, 1.45), WC = pick(318, 440), WM = pick(160, 220), PUSH = pick(1, 1.35)
const press = (b) => PUSH * (95 * wob(sec(b - 17), 2.1, 5) + 150 * wob(sec(b - 18), 1.9, 5) + (b > 19 ? 175 * spring(sec(b - 19), 1.8, 7) + 90 * step(b, 19.1, SNAP, E.q2) : 0))
const sag = (x, b) => { const p = b < SNAP ? press(b) : (press(SNAP) * kick(sec(b - SNAP), 5, 7)); return p * Math.exp(-(((x - CX) / pick(470, 290)) ** 2)) }
const heavy = (b) => pick(120, 150) + 45 * spring(sec(b - 17), 2, 8) + 55 * spring(sec(b - 18), 2, 8) + 90 * spring(sec(b - 19), 2, 8)
function weightHero(b) {
  const s = heavy(b), cap = BASE - WC, HOVER = pick(170, 430); if (b < 16.35) return { x: CX, y: lerp(-320, HOVER, step(b, 15.55, 16.35, E.out)), s, r: TAU / 4 * step(b, 15.6, 16.7, E.soft) }
  if (b < 17) { const u = inv(16.35, 17, b); return { x: CX, y: lerp(HOVER, cap, u * u), s, sy: 1 + .3 * u, sx: 1 - .2 * u } }
  for (const [t0, t1, hh] of [[17, 18, pick(215, 330)], [18, 19, pick(150, 230)]]) if (b < t1) { const go = t0 + .3; if (b < go) { const p = clamp(press(b) / 100); return { x: CX, y: cap + sag(CX, b), s, sx: 1 + .3 * p, sy: 1 - .24 * p } } const u = inv(go, t1, b), y0 = cap + sag(CX, go), v = Math.abs(1 - 2 * u); return { x: CX, y: lerp(y0, cap, u) - 4 * hh * u * (1 - u), s, sy: 1 + .16 * v, sx: 1 - .1 * v } }
  const p = kick(sec(b - 19), 3, 8); return { x: CX, y: cap + sag(CX, b), s, sx: 1.06 + .3 * p, sy: .95 - .24 * p }
}
export function weight(ctx, b, over) {
  if (!over) ground(ctx, C.ox); const cam = tr(b, [[SNAP, 0], [20, H, bez(.5, 0, .5, 1)]]); ctx.save(); ctx.translate(0, -cam)
  const wg = (i) => { const d = Math.abs(i - 2.5) - .5; return clamp(.5 * Math.exp(-((d / 1.1) ** 2)) * spring(sec(b - 17 - d * .1), 2, 7) + .5 * Math.exp(-((d / 2.2) ** 2)) * spring(sec(b - 18 - d * .1), 2, 7) + spring(sec(b - 19 - d * .06), 2, 7)) }, wd = fit(WE, pick(1600, 960), { size: WS, wg }), L = layout(WE, { size: WS, wd, wg }), x0 = CX - L.width / 2, inn = (i) => 1 - step(b, 15.6 + hash(i) * .2, 16.5 + hash(i) * .25, E.out)
  ctx.fillStyle = C.tomato
  for (const l of L) { const cx = x0 + l.x + l.w / 2, fl = Math.sin(b * 1.5 + l.i * 1.1) * 14 * (1 - step(b, 16.7, 17)), t = sec(b - SNAP), side = Math.sign(cx - CX), near = Math.exp(-(((cx - CX) / pick(420, 260)) ** 2)), dy = -pick(760, 1250) * inn(l.i) + fl - (t > 0 ? pick(1500, 2600) * near * t : 0), dx = t > 0 ? side * 900 * t * near : 0, r = t > 0 ? side * 3 * t * near : 0, c = Math.cos(r), s = Math.sin(r)
    ctx.beginPath(); trace(ctx, l.g, (px, py) => { const x = px * l.k - l.w / 2, y = -py * l.k * YS, X = cx + x; const Y = BASE + sag(X, b) * (b > SNAP ? 1 - near : 1) + y + WM; const ry = y + WM; return [cx + x * c - ry * s + dx, BASE + (Y - BASE - ry) + x * s + ry * c - WM + dy] }, 5); ctx.fill() }
  if (b < SNAP) { const h = weightHero(b); square(ctx, h.x, h.y - h.s / 2 * (h.sy ?? 1), h.s, h) }
  if (cam > 0) { ctx.translate(0, H); ctx.fillStyle = C.cobalt; ctx.fillRect(-2, 0, W + 4, H + 4); band(ctx, b) }
  if (b >= SNAP) { const u = inv(SNAP, 20, b), h = weightHero(SNAP - .001), y0 = h.y - h.s / 2 - H, s = lerp(h.s, 170, E.io(u)); ctx.save(); if (cam <= 0) ctx.translate(0, H); square(ctx, lerp(CX, HX, u), lerp(y0, FY - 85, u * u), s, { r: -TAU / 4 * u, sy: 1 + .2 * u, sx: 1 - .1 * u }); ctx.restore() }
  ctx.restore()
}

// ---------------------------------------------------------------- wait for it
const HX = pick(430, 400), FY = pick(840, 1430), ZOOM = pick(.16, .03), GO = 24, strain = (b) => tr(b, [[20.6, 0], [22, .42, E.soft], [23.2, .82, E.soft], [23.9, 1.12, E.soft]]), DARK = mix(C.cobalt, '#0A0F6E', .38)
function band(ctx, b) { const y = FY + pick(340, 560) * step(b, GO, GO + .5, E.in); if (y < H) { ctx.fillStyle = DARK; ctx.fillRect(-300, y, W + 600, H) } }
function words(ctx, b) {
  ctx.fillStyle = C.sky
  if (TALL) {                                                                       // the tall film has room to let the words pile up, each one bigger than the last
    for (const [r, str, a, base, cap] of [[0, 'WAIT', 20.5, 514, 210], [1, 'FOR', 21.5, 822, 252], [2, 'IT', 22.5, 1246, 368]]) {
      if (b < a) continue; const size = cap / CAP, wd = fit(str, 890, { size, wg: 1 }), L = layout(str, { size, wd, wg: 1 }), g = step(b, GO, GO + .5, E.in)
      for (const l of L) { const h = spring(sec(b - a - l.i * .05), 2.1, 8); if (h <= 0) continue; ctx.beginPath(); trace(ctx, l.g, (px, py) => { const y = py * l.k * h; return [112 + l.x + px * l.k - y * lerp(.17 * strain(b), -1.5, g) + 1700 * step(b, GO + (2 - r) * .05 + l.i * .04, GO + .5 + (2 - r) * .05 + l.i * .04, E.in), base - y] }); ctx.fill() }
    }
    return
  }
  for (const [str, a, z] of [['WAIT', 20.5, 21.4], ['FOR', 21.5, 22.4], ['IT', 22.5, 99]]) {
    if (b < a || b > z + .4) continue; const size = 700, wd = fit(str, str === 'IT' ? 560 : str === 'FOR' ? 880 : 1020, { size, wg: 1 }), L = layout(str, { size, wd, wg: 1 }), lean = .34 * strain(b), g = step(b, GO, GO + .55, E.in)
    for (const l of L) { const h = spring(sec(b - a - l.i * .05), 2.1, 8) * (1 - step(b, z + l.i * .03, z + .22 + l.i * .03, E.in)); if (h <= 0) continue; ctx.beginPath(); trace(ctx, l.g, (px, py) => { const y = py * l.k * h; return [760 + l.x + px * l.k - y * lerp(lean, -1.6, g) + 2600 * step(b, GO + l.i * .05, GO + .6 + l.i * .05, E.in), 840 - y] }); ctx.fill() }
  }
}
export function wait(ctx, b) {
  ground(ctx, C.cobalt); const t = strain(b), z = 1 + ZOOM * t * t, ax = pick(HX, CX); ctx.save(); ctx.translate(ax, FY); ctx.scale(z, z); ctx.translate(-ax, -FY); band(ctx, b); words(ctx, b)
  const k = kick(sec(b - 20), 3, 7), n = t ** 3 * 5; square(ctx, HX - 95 * t + Math.sin(b * 47) * n, FY, 170, { foot: true, sx: 1 + .5 * k * (b > 20 ? 1 : 0) + .42 * t, sy: 1 - .42 * k * (b > 20 ? 1 : 0) - .46 * t, sk: .42 * t + Math.sin(b * 61) * n * .003 }); ctx.restore()
}

// ---------------------------------------------------------------- follow through
const PATH = curve(TALL ? [[270, 1350], [540, 1410], [820, 1290], [955, 980], [900, 620], [640, 410], [330, 450], [140, 720], [130, 1050], [290, 1270], [560, 1290], [760, 1110], [775, 830], [620, 655], [420, 690], [360, 840], [540, 900]] : [[300, 760], [900, 720], [1420, 470], [1650, 210], [1790, 480], [1560, 850], [1080, 900], [560, 780], [250, 470], [470, 180], [900, 210], [1230, 520], [1060, 800], [740, 790], [600, 590], [700, 440], [900, 540]], 3), RIB = pick(156, 144), SAY = 'FOLLOW THROUGH    ', fly = bez(.22, .42, .3, 1)
export function follow(ctx, b) {
  ground(ctx, C.cobalt); if (b < GO + .7) { ctx.save(); const z = 1 + ZOOM * 1.25 * (1 - step(b, GO, GO + .4, E.out)), ax = pick(HX, CX); ctx.translate(ax, FY); ctx.scale(z, z); ctx.translate(-ax, -FY); band(ctx, b); words(ctx, b); ctx.restore() }
  const s = PATH.len * fly(inv(GO, 27.1, b)), eat = step(b, 27.2, 28.35, bez(.6, 0, .75, .4)), size = pick(148, 136), tail0 = Math.max(0, s - 4300), tail = lerp(tail0, s, eat), still = 1 - step(b, 26.4, 27.6), amp = (q) => (Math.sin(q / 170 - b * 5.5) * 26 * inv(200, 2600, s - q)) * (still + .0)
  const at = (q, n) => { const [x, y, tx, ty] = PATH.at(q), o = n + amp(q); return [x - ty * o, y + tx * o] }
  const M = layout(SAY, { size, wd: 112, wg: 1 }), per = M.width + size * .1, slide = (tail0 - tail) , marks = []; for (let n = 0; n * per < s + per; n++) for (const l of M) if (l.c !== ' ') { const e = s - 150 - n * per - (M.width - l.x) + 0; if (e > tail + 6 && e + l.w < s - 40) marks.push({ l, e }) }
  marks.sort((p, q) => p.e - q.e); let m = 0
  for (let q = tail; q < s; q += 14) {
    const e = Math.min(q + 15.5, s), wide = (z) => RIB / 2 * Math.min(1, .1 + (z - tail) / 160), quad = (k, c) => { const a = wide(q) + k, z = wide(e) + k; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(...at(q, -a)); ctx.lineTo(...at(e, -z)); ctx.lineTo(...at(e, z)); ctx.lineTo(...at(q, a)); ctx.fill() }
    quad(9, C.cobalt); quad(0, C.butter)
    while (m < marks.length && marks[m].e + marks[m].l.w < q - 10) { const { l, e: s0 } = marks[m++], cap = CAP * size; ctx.fillStyle = C.ox; ctx.beginPath(); trace(ctx, l.g, (px, py) => at(s0 + px * l.k, cap / 2 - py * l.k), 3); ctx.fill() }
  }
  const [x, y, tx, ty] = PATH.at(s), v = 1 - inv(25.6, 27, b), d = step(b, 27.0, 28.3, E.io), a = Math.atan2(ty, tx), gulp = eat > 0 && eat < 1 ? .09 * Math.sin(b * 25) : 0, R = lerp(a, Math.round(a / (TAU / 4)) * TAU / 4, step(b, 26.2, 27.2)) 
  square(ctx, x, y, lerp(190, 120, d) * (1 + gulp) * (1 + .35 * kick(sec(b - 28.3), 3, 9) * (b > 28.3 ? 1 : 0)), { r: R, sx: 1 + .3 * v, sy: 1 - .15 * v })
}
