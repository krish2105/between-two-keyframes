// Time, easing, colour, letters. Everything in the film is a pure function of the time, so any frame can be drawn on its own.
import TYPE from './type.js'
// The film has two shapes, wide (16:9) and tall (9:16). pick(wide, tall) chooses a measure for the one being drawn.
export const TALL = new URLSearchParams(location.search).has('tall'), pick = (wide, tall) => TALL ? tall : wide
export const W = pick(1920, 1080), H = pick(1080, 1920), CX = W / 2, CY = H / 2, BEAT = .5, TAU = Math.PI * 2
export const C = { grey: '#D2D2D8', slate: '#8B8B95', ink: '#26222C', tomato: '#FF4A1C', pink: '#FFB0DA', ox: '#4A0820', cobalt: '#2231F5', sky: '#A9DBFF', butter: '#FFCB2E', milk: '#FFFFFF' }

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
export const lerp = (a, b, t) => a + (b - a) * t
export const inv = (a, b, x) => clamp((x - a) / (b - a))
export const mod = (a, n) => ((a % n) + n) % n
export function bez(x1, y1, x2, y2) {
  const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { f(x1, x2, t) < x ? lo = t : hi = t; t = (lo + hi) / 2 } return f(y1, y2, t) }
}
export const E = { lin: (x) => clamp(x), out: bez(.16, 1, .3, 1), in: bez(.7, 0, .84, 0), io: bez(.76, 0, .24, 1), soft: bez(.45, 0, .2, 1), back: bez(.34, 1.56, .64, 1), wind: bez(.6, -.5, .7, .4), q2: (x) => x * x, q2o: (x) => 1 - (1 - x) * (1 - x), sine: (x) => .5 - .5 * Math.cos(Math.PI * clamp(x)) }
export const step = (b, a, z, e = E.io) => e(inv(a, z, b))                       // 0 to 1 between two beats
export const spring = (t, f = 2, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * (Math.cos(TAU * f * t) + d / (TAU * f) * Math.sin(TAU * f * t))   // t in seconds, settles at 1
export const wob = (t, f = 3, d = 6) => t <= 0 ? 0 : Math.exp(-d * t) * Math.sin(TAU * f * t)
export const kick = (t, f = 3, d = 6) => t <= 0 ? 0 : Math.exp(-d * t) * Math.cos(TAU * f * t)
export function tr(b, keys) { if (b <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (b < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (keys[i][2] ?? E.io)(inv(keys[i - 1][0], keys[i][0], b))); return keys.at(-1)[1] }
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lin = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = (v) => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055
const lab = (h) => { const [r, g, b] = rgb(h).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s] }
const labs = {}, L = (h) => labs[h] ??= lab(h)
export function mix(a, b, t) {                                                    // blends in a perceptual space, so no muddy middles
  if (t <= 0) return a; if (t >= 1) return b
  const p = L(a), q = L(b), [x, y, z] = p.map((v, i) => lerp(v, q[i], t)), l = (x + .3963377774 * y + .2158037573 * z) ** 3, m = (x - .1055613458 * y - .0638541728 * z) ** 3, s = (x - .0894841775 * y - 1.291485548 * z) ** 3
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map((v) => Math.round(clamp(gam(clamp(v))) * 255).toString(16).padStart(2, '0')).join('')
}

// ---- letters: outlines are blended between six masters (width 50, 100, 150 and weight 100, 900)
const cache = new Map()
export function glyph(c, wd = 100, wg = 1) {
  const key = c + Math.round(wd * 20) + '_' + Math.round(wg * 1000); let g = cache.get(key); if (g) return g
  const src = TYPE.glyphs[c] ?? TYPE.glyphs[' '], hi = wd > 100, u = hi ? (wd - 100) / 50 : (wd - 50) / 50, a = hi ? 1 : 0, w = [(1 - u) * (1 - wg), u * (1 - wg), (1 - u) * wg, u * wg], ix = [a, a + 1, a + 3, a + 4]
  const val = (p, o) => p[ix[0] * o.s + o.k] * w[0] + p[ix[1] * o.s + o.k] * w[1] + p[ix[2] * o.s + o.k] * w[2] + p[ix[3] * o.s + o.k] * w[3]
  g = { a: val(src.a, { s: 1, k: 0 }), c: (src.c ?? []).map((q) => q.map((p) => [val(p, { s: 2, k: 1 }), val(p, { s: 2, k: 2 }), p[0]])) }
  if (cache.size > 6000) cache.clear(); cache.set(key, g); return g
}
const kern = (p, wd, wg) => { const k = TYPE.kern[p]; if (!k) return 0; const hi = wd > 100, u = hi ? (wd - 100) / 50 : (wd - 50) / 50, a = hi ? 1 : 0; return lerp(lerp(k[a], k[a + 1], u), lerp(k[a + 3], k[a + 4], u), wg) }
export const CAP = TYPE.cap / TYPE.upm                                            // height of a capital for size 1
export function trace(ctx, g, f, cut = 1) {                                       // draws a letter; f moves every point, cut splits edges so that they can bend
  for (const q of g.c) {
    const n = q.length, pts = []; for (let i = 0; i < n; i++) { const p = q[i], r = q[(i + 1) % n]; pts.push(p); if (!p[2] && !r[2]) pts.push([(p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 1]) }
    let s = pts.findIndex((p) => p[2]); const m = pts.length; let last = pts[s]; const o = f(last[0], last[1]); ctx.moveTo(o[0], o[1])
    for (let i = 1; i <= m; i++) {
      const p = pts[(s + i) % m]
      if (p[2]) { for (let k = 1; k <= cut; k++) { const e = f(lerp(last[0], p[0], k / cut), lerp(last[1], p[1], k / cut)); ctx.lineTo(e[0], e[1]) } last = p }
      else {
        const z = pts[(s + ++i) % m]
        if (cut === 1) { const a = f(p[0], p[1]), e = f(z[0], z[1]); ctx.quadraticCurveTo(a[0], a[1], e[0], e[1]) }
        else for (let k = 1; k <= cut; k++) { const t = k / cut, v = 1 - t, e = f(v * v * last[0] + 2 * v * t * p[0] + t * t * z[0], v * v * last[1] + 2 * v * t * p[1] + t * t * z[1]); ctx.lineTo(e[0], e[1]) }
        last = z
      }
    }
    ctx.closePath()
  }
}
export function layout(str, { size = 100, wd = 100, wg = 1, track = 0 } = {}) {    // wd and wg may be functions of the letter's number
  const k = size / TYPE.upm, fw = typeof wd === 'function' ? wd : () => wd, fg = typeof wg === 'function' ? wg : () => wg; let x = 0
  const L = [...str].map((c, i) => { const a = fw(i), b = fg(i), g = glyph(c, a, b); if (i) x += kern(str[i - 1] + c, a, b) * k; const o = { c, i, g, x, w: g.a * k, k }; x += g.a * k + track * size; return o })
  return Object.assign(L, { width: x - track * size, size, k })
}
export function fit(str, width, o) { let lo = 50, hi = 150; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; layout(str, { ...o, wd: m }).width < width ? lo = m : hi = m } return (lo + hi) / 2 }   // the width setting that fills a given space
export function text(ctx, str, x, y, o = {}) {                                     // plain text; o.each(letter) may return dx, dy, r, sx, sy, a
  const L = layout(str, o), x0 = x - L.width * (o.align ?? 0), k = L.k; if (o.color) ctx.fillStyle = o.color
  for (const l of L) {
    if (l.c === ' ') continue; const m = o.each?.(l, L) ?? {}; if (m.a === 0) continue
    ctx.save(); if (m.a !== undefined) ctx.globalAlpha *= clamp(m.a); ctx.translate(x0 + l.x + l.w / 2 + (m.dx ?? 0), y + (m.dy ?? 0)); if (m.r) ctx.rotate(m.r); if (m.sk) ctx.transform(1, 0, m.sk, 1, 0, 0); ctx.scale(m.sx ?? 1, m.sy ?? 1)
    ctx.beginPath(); trace(ctx, l.g, (px, py) => [px * k - l.w / 2, -py * k]); if (m.color) ctx.fillStyle = m.color; ctx.fill(); ctx.restore()
  }
  return L
}
export function spans(L, y) {                                                       // where a horizontal line at height y (font units) crosses a word: [from, to] pairs
  const out = []
  for (const l of L) { const xs = []; for (const q of l.g.c) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push([a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]) } xs.sort((p, q) => p[0] - q[0]); let d = 0, s = 0; for (const [x, w] of xs) { if (!d) s = x; d += w; if (!d) out.push([l.x + s * l.k, l.x + x * l.k]) } }
  return out.sort((a, b) => a[0] - b[0])
}
export function square(ctx, x, y, s, { r = 0, sx = 1, sy = 1, sk = 0, color = C.pink, foot = false } = {}) {   // the hero; foot keeps its lower edge where it stands
  ctx.save(); ctx.translate(x, foot ? y : y); if (sk) ctx.transform(1, 0, sk, 1, 0, 0); ctx.rotate(r); ctx.scale(sx, sy); ctx.fillStyle = color; ctx.fillRect(-s / 2, foot ? -s : -s / 2, s, s); ctx.restore()
}
export const diamond = (ctx, x, y, s, color, o = {}) => square(ctx, x, y, s, { r: Math.PI / 4, color, ...o })
export const ground = (ctx, color) => { ctx.fillStyle = color; ctx.fillRect(-2, -2, W + 4, H + 4) }
export function curve(pts, soft = 0) {                                                        // smooth path through points, measured by its length
  const P = [], n = pts.length, g = (i) => pts[clamp(i, 0, n - 1)]
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 60; k++) { const t = k / 60, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; P.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))) }
  P.push(pts[n - 1]); for (let z = 0; z < soft; z++) { const o = P.map((p) => [...p]); for (let i = 1; i < P.length - 1; i++) { const w = Math.min(14, i, P.length - 1 - i); let a = 0, b = 0; for (let k = -w; k <= w; k++) { a += o[i + k][0]; b += o[i + k][1] } P[i] = [a / (2 * w + 1), b / (2 * w + 1)] } }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const len = S.at(-1), at = (s) => { const q = clamp(s, 0, len); let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; S[m] <= q ? lo = m : hi = m } const t = (q - S[lo]) / (S[hi] - S[lo] || 1), a = P[lo], b = P[hi], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / d, ty = (b[1] - a[1]) / d, e = s - q; return [lerp(a[0], b[0], t) + tx * e, lerp(a[1], b[1], t) + ty * e, tx, ty] }
  return { len, at }
}
