// Beats 28.5 to 60: one tile becomes a pattern, the pattern becomes a place
import * as THREE from '/three/three.module.js'
import { W, H, CX, CY, TALL, pick, CAP, fit, trace, BEAT, TAU, C, clamp, lerp, inv, mod, hash, E, bez, step, spring, wob, kick, tr, mix, layout, square, ground } from './kit.js'
import { tall } from './one.js'
const sec = (b) => b * BEAT, S = 120, NX = W / S, NY = H / S, MI = (NX - 1) / 2, MJ = (NY - 1) / 2, turned = ([i, j]) => TALL ? [j, i] : [i, j], HUE = [C.pink, C.tomato, C.butter, C.sky]

// ---- the square folds over its own edge, nine times, until it fills the screen
const FOLD = [['x', 1], ['x', -1], ['y', 1], ['x', 1], ['y', -1], ['x', -1], ['y', 1], ['y', -1], ['x', 1]].map(([v, d]) => [TALL ? (v === 'x' ? 'y' : 'x') : v, d]), F0 = 28.5
const folds = (() => { const [i0, j0] = turned([7, 4]); let all = [[i0, j0, 0]], box = [i0, i0, j0, j0]; const out = []; FOLD.forEach(([ax, dir], n) => { const v = ax === 'x' ? 0 : 1, lo = box[v * 2], hi = box[v * 2 + 1], edge = dir > 0 ? hi + 1 : lo, add = all.map(([i, j, c]) => { const q = [i, j]; q[v] = 2 * edge - 1 - q[v]; return [q[0], q[1], (c + 1 + (n > 5 ? 1 : 0)) % 4, c] }); out.push({ v, edge: edge * S, old: all, add }); all = [...all, ...add]; if (dir > 0) box[v * 2 + 1] = hi + (hi - lo + 1); else box[v * 2] = lo - (hi - lo + 1) }); return Object.assign(out, { all }) })()
const first = {}; for (const [i, j, c] of folds.all) first[i + ',' + j] = c
const seen = ([i, j]) => i >= -1 && i <= NX && j >= -1 && j <= NY

// ---- then every tile turns, and new pictures appear
const ring = (i, j) => [[2, 1], [3, 0]][i & 1][j & 1], block = (i, j, n) => HUE[(first[(i >> 1) + ',' + (j >> 1)] ?? 0) + n & 3]
const LOOKS = [
  { t: 33, rot: () => 0, col: (i, j) => [HUE[first[i + ',' + j]], HUE[(first[i + ',' + j] + 1) % 4]], bulge: 1, cut: 0, from: [MI, MJ] },
  { t: 34, rot: ring, col: (i, j) => [C.cobalt, block(i + 2, j + 2, 0)], bulge: 1, cut: 0, from: [0, 0] },
  { t: 35, rot: (i, j) => ring(i + 1, j + (i >> 1 & 1)), col: (i, j) => [C.cobalt, (i >> 1) + j & 1 ? C.pink : C.sky], bulge: 1, cut: .5, from: [NX - 1, NY - 1] },
  { t: 36, rot: (i, j) => ((i >> 1) + (j >> 1)) % 2 ? ring(i, j) : (ring(i, j) + 2) % 4, col: (i, j) => [C.butter, (i + j) & 1 ? C.tomato : C.ox], bulge: 0, cut: 0, from: turned([15, 0]) },
  { t: 37, rot: (i, j) => hash(i * 17 + j * 31) < .5 ? 0 : 2, col: () => [C.ox, C.pink], bulge: 1, cut: .62, from: turned([0, 8]) },
]
const far = (o, i, j) => Math.hypot(i - o[0], j - o[1]) * .035
function tile(ctx, b, i, j) {
  let n = 0; while (n < LOOKS.length - 1 && b >= LOOKS[n + 1].t + far(LOOKS[n + 1].from, i, j) - .1) n++
  const a = LOOKS[n], u = inv(a.t + far(a.from, i, j) - .1, a.t + far(a.from, i, j) + .55, b), p = LOOKS[Math.max(0, n - 1)], e = E.back(u); let r = 0; for (let k = 1; k < n; k++) r += mod(LOOKS[k].rot(i, j) - LOOKS[k - 1].rot(i, j), 4)
  const turn = n ? mod(a.rot(i, j) - p.rot(i, j), 4) : 0, q = r + turn * e + (n ? LOOKS[0].rot(i, j) : 0), th = q * TAU / 4, s = 1 / (Math.abs(Math.cos(th)) + Math.abs(Math.sin(th))), c0 = p.col(i, j), c1 = a.col(i, j), m = clamp(u * 2.2 - .5), bulge = lerp(p.bulge, a.bulge, E.io(u)), cut = lerp(p.cut, a.cut, E.io(u)), R = n ? 1 : spring(sec(b - a.t - far(a.from, i, j)), 1.8, 7)
  ctx.save(); ctx.translate(i * S + S / 2, j * S + S / 2); ctx.rotate(th); ctx.scale(s, s); const h = S / 2 + .4; ctx.fillStyle = n ? mix(c0[0], c1[0], m) : c1[0]; ctx.fillRect(-h, -h, h * 2, h * 2)
  if (R > 0) { const z = .5523 * bulge + (1 - bulge) / 3, k = 2 * h * R, arc = (g, back) => { const P = [[g, 0], [g, g * z], [g * z, g], [0, g]]; if (bulge < 1) { P[1] = [lerp(g * 2 / 3, g, bulge), lerp(g / 3, g * .5523, bulge)]; P[2] = [P[1][1], P[1][0]] } if (back) P.reverse(); ctx.lineTo(P[0][0] - h, P[0][1] - h); ctx.bezierCurveTo(...P[1].map((v) => v - h), ...P[2].map((v) => v - h), ...P[3].map((v) => v - h)) }; ctx.fillStyle = n ? mix(c0[1], c1[1], m) : c1[1]; ctx.beginPath(); ctx.moveTo(-h, -h); if (cut > .01) { ctx.moveTo(k - h, -h); arc(k, false); arc(k * cut, true) } else arc(k, false); ctx.closePath(); ctx.fill() }
  ctx.restore()
}
// ---- the word is printed on the backs of the tiles
let print
function rhythm() {
  if (print) return print; print = new OffscreenCanvas(W * 2, H * 2); const x = print.getContext('2d'); x.scale(2, 2); ground(x, C.butter); x.fillStyle = C.ox
  if (TALL) {                                                                       // the word four times, 2, 3, 4 and 7 tiles high
    let y = 0; for (const n of [2, 3, 4, 7]) { const high = n * S - 30, o = { size: high / CAP, wg: 1 }; if (n === 2) { o.wd = fit('RHYTHM', 1000, o); const L = layout('RHYTHM', o); x.beginPath(); for (const l of L) trace(x, l.g, (px, py) => [CX - L.width / 2 + l.x + px * l.k, y + S * n - 15 - py * l.k]); x.fill() } else { const k = 1000 / layout('RHYTHM', { size: 2000, wd: 50, wg: 1 }).width, L = layout('RHYTHM', { size: 2000 * k, wd: 50, wg: 1 }); for (const l of L) tall(x, l, CX - L.width / 2 + l.x, y + 15, y + 15 + high, .5, k) } y += n * S }
    return print
  }
  const k = 1840 / layout('RHYTHM', { size: 2000, wd: 50, wg: 1 }).width, L = layout('RHYTHM', { size: 2000 * k, wd: 50, wg: 1 }); for (const l of L) tall(x, l, 960 - L.width / 2 + l.x, 50, 1030, .5, k); return print
}
export const floorColor = (i, j) => { const h = hash(i * 7.3 + j * 19.7); return h < .09 ? C.tomato : h < .17 ? C.butter : h < .27 ? C.sky : h < .64 ? C.cobalt : mix(C.cobalt, '#0A0F6E', .38) }
const slide = (j, b) => W * (j & 1 ? -1 : 1) * step(b, 39.35 + j * pick(.06, .034), 40.55 + j * pick(.06, .034), bez(.7, 0, .15, 1))
export function pattern(ctx, b) {
  ground(ctx, b < 34 ? C.cobalt : C.ox)
  if (b < 33 - .1) {
    let n = 0; while (n < folds.length - 1 && b >= F0 + (n + 1) * .5) n++
    const f = folds[n], u = E.io(inv(F0 + n * .5, F0 + n * .5 + .46, b)), c = -Math.cos(Math.PI * u), up = Math.sin(Math.PI * u); if (b < F0) { square(ctx, ...pick([900, 540], [540, 900]), 120); return }
    for (const t of f.old) if (seen(t)) { ctx.fillStyle = HUE[t[2]]; ctx.fillRect(t[0] * S - .4, t[1] * S - .4, S + .8, S + .8) }
    const js = f.old.map((t) => t[1 - f.v]), mid = (Math.min(...js) + Math.max(...js) + 1) / 2 * S, z = 1 + .16 * up
    ctx.save(); if (f.v === 0) { ctx.translate(f.edge, mid); ctx.scale(c, z); ctx.translate(-f.edge, -mid) } else { ctx.translate(mid, f.edge); ctx.scale(z, c); ctx.translate(-mid, -f.edge) }
    for (const t of f.add) { ctx.fillStyle = mix(mix(HUE[t[3]], HUE[t[2]], n < 4 ? (c < 0 ? 0 : 1) : inv(-.7, .7, c)), C.ox, (n < 4 ? .3 : .07) * up); ctx.fillRect(t[0] * S - .4, t[1] * S - .4, S + .8, S + .8) } ctx.restore(); return
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = 38 + i * pick(.035, .015) + j * pick(.015, .035), z = 41.1 + Math.hypot(i - MI, j - MJ) * .05, u = E.io(inv(a, a + .5, b)), v = E.io(inv(z, z + .5, b)), f = v > 0 ? v : u, sy = Math.abs(Math.cos(Math.PI * f)), side = v > .5 ? 2 : u > .5 ? 1 : 0
    if (side === 0 && u === 0) { tile(ctx, b, i, j); continue }
    ctx.save(); ctx.translate(0, j * S + S / 2); ctx.scale(1, sy); ctx.translate(0, -j * S - S / 2)
    if (side === 0) tile(ctx, b, i, j); else if (side === 2) { ctx.fillStyle = floorColor(i, j); ctx.fillRect(i * S - .4, j * S - .4, S + .8, S + .8) }
    else { const img = rhythm(), x = mod(i * S - slide(j, b), W), w1 = Math.min(S, W - x); ctx.drawImage(img, x * 2, j * S * 2, w1 * 2, S * 2, i * S - .3, j * S, w1 + .6, S); if (w1 < S - .01) ctx.drawImage(img, 0, j * S * 2, (S - w1) * 2, S * 2, i * S + w1 - .3, j * S, S - w1 + .6, S) }
    if (f > 0 && f < 1) { ctx.globalAlpha = .35 * Math.sin(Math.PI * f); ctx.fillStyle = C.ox; ctx.fillRect(i * S, j * S, S, S) } ctx.restore()
  }
}

// ---------------------------------------------------------------- depth: the same tiles, now with a third dimension
const [X0, X1, Z0, Z1] = pick([-34, 50, -30, 34], [-32, 40, -42, 46]), N = (X1 - X0) * (Z1 - Z0), DEEP = 900, at = (i) => i * S + 60
const FONT = { D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'] }
const LOW = { D: ['####.', '#...#', '#...#', '#...#', '####.'], E: ['#####', '#....', '####.', '#....', '#####'], P: ['####.', '#...#', '####.', '#....', '#....'], T: ['#####', '..#..', '..#..', '..#..', '..#..'], H: ['#...#', '#...#', '#####', '#...#', '#...#'] }
const lit = {}; if (TALL) [...'DEPTH'].forEach((c, n) => LOW[c].forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') lit[(n % 2 * 6 + x - 1) + ',' + (n * 4 + y - 3)] = n }))); else [...'DEPTH'].forEach((c, n) => FONT[c].forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') lit[(n * 6 + x - 7) + ',' + (y + 1)] = n })))
// where the cube lands, one tile a beat: across the waves, down the street, then on every letter
const HOPS = TALL ? [[42.5, 4, 7.5], [44, 5, 6], [45, 7, 8], [46, 4, 9], [47, 2, 6], [48, 5, 5], [49, 6, 2], [50, 5, -1], [51, 6, -4], [52, 5, -1], [53, -1, -1], [54, 5, 3], [55, 0, 7], [56, 7, 11], [57, 1, 15], [59, 4, 7.5]] : [[42.5, 7.5, 4], [44, 9, 3], [45, 11, 5], [46, 8, 6], [47, 6, 3], [48, 9, 2], [49, 10, -1], [50, 9, -4], [51, 10, -7], [52, 9, -4], [53, -7, 2], [54, -1, 4], [55, 5, 4], [56, 13, 1], [57, 19, 4], [59, 7.5, 4]]
const env = (b, a, c, d, e) => step(b, a, c, E.sine) * (1 - step(b, d, e, E.sine))
function height(i, j, b) {
  const calm = env(b, 43, 44.6, 57.3, 59), w1 = env(b, 43, 45, 48, 50), w2 = env(b, 47.6, 50, 51.7, 53), word = env(b, 52, 53.4, 57.5, 58.8)
  let h = w1 * 120 * (Math.sin(i * .55 + b * 1.4) + Math.cos(j * .5 - b * 1.2)) + w2 * ((i > pick(8, 4) && i < pick(11.5, 7.5)) ? -60 : 60 + 760 * hash(i * 3.7 + j * 11.1) ** 2)
  const n = lit[i + ',' + j]; if (n !== undefined) h += pick(330, 200) * spring(sec(b - 52.2 - n * .16 - (TALL ? j + 4 - n * 4 : j) * .03), 1.6, 6) * (1 - step(b, 57.6 + n * .12, 58.6 + n * .12, E.in)); else h -= word * (40 + 26 * Math.sin(i * .6 + j * .8 + b * 2))
  for (const [t, x, z] of HOPS) { const d = Math.hypot(i - x, j - z), q = sec(b - t) - d * .035; if (q > 0 && q < 1.1 && t > 43 && t < 59) h -= (d < .8 ? 70 : 125 * Math.exp(-d * .14)) * wob(q, 2.6, 6) / .6 }
  return h * calm
}
const cubeAt = (b) => { let n = 0; while (n < HOPS.length - 1 && b >= HOPS[n + 1][0]) n++; const [t0, x0, z0] = HOPS[n], h0 = (q) => height(Math.round(x0 - .01), Math.round(z0), q); if (n === HOPS.length - 1 || b < t0 + .2) { const k = b > 43 ? kick(sec(b - t0), 3, 9) : 0; return { x: at(x0), z: at(z0), y: h0(b), sx: 1 + .4 * k, sy: 1 - .4 * k, r: 0, t: 0 } } const [t1, x1, z1] = HOPS[n + 1], a = n ? t0 + .2 : t1 - 1, u = inv(a, t1, b), hh = t1 - t0 > 1.6 && n ? 1500 : 330, v = Math.abs(1 - 2 * u); return { x: lerp(at(x0), at(x1), u), z: lerp(at(z0), at(z1), u), y: lerp(h0(a), height(Math.round(x1 - .01), Math.round(z1), t1), u) + 4 * hh * u * (1 - u), sx: 1 - .15 * v * (u > 0 ? 1 : 0), sy: 1 + .25 * v * (u > 0 ? 1 : 0), r: E.io(u) * TAU / 4, t: Math.atan2(x1 - x0, z1 - z0) } }
let world; const col = {}, rgb = (h) => col[h] ??= new THREE.Color(h)
function build() {
  const scene = new THREE.Scene(), amb = new THREE.Color().setRGB(.40, .36, .62), sun = new THREE.DirectionalLight(), dir = new THREE.Vector3(-.62, 1.25, .42).normalize(); scene.add(new THREE.AmbientLight(amb, Math.PI)); sun.color.setRGB(1 - amb.r, 1 - amb.g, 1 - amb.b); sun.intensity = Math.PI / dir.y; sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = 2; Object.assign(sun.shadow.camera, { left: -3600, right: 3600, top: 3000, bottom: -3000, near: 10, far: 9000 }); scene.add(sun, sun.target)
  const box = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshLambertMaterial(), mesh = new THREE.InstancedMesh(box, mat, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); scene.add(mesh)
  const cube = new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: C.pink })); cube.castShadow = true; scene.add(cube); const back = mix(C.cobalt, '#0A0F6E', .7); scene.background = new THREE.Color(back); scene.fog = new THREE.Fog(back, 1, 2)
  return { scene, sun, dir, mesh, cube, cam: new THREE.PerspectiveCamera(), rs: {} }
}
function pose(w, b) {
  const { mesh, cube, sun, dir, cam } = w, M = mesh.instanceMatrix.array, K = mesh.instanceColor.array; let n = 0; M.fill(0); const last = 59
  const e = E.io, ph = tr(b, [[42.6, 0], [44.4, .92, e], [48, 1.0, E.sine], [50.2, 1.36, e], [51.4, 1.33, E.sine], [53.2, .72, e], [57.4, .86, E.sine], [59.6, 0, e]]), th = tr(b, [[42.6, 0], [44.6, -.62, e], [48, -.95, E.sine], [50.2, -.1, e], [51.4, .06, E.sine], [53.2, pick(.2, .04), e], [57.4, pick(-.22, -.12), E.sine], [59.6, 0, e]]), fov = tr(b, [[47.6, 6], [50.2, 66, e], [51.4, 66], [53.2, 24, e], [57.4, 22], [59.6, 6, e]]), far = pick([1500, 1320, 640, 700, 2350, 2200], [2500, 2200, 1000, 1100, 3080, 2920]), V = tr(b, [[42.6, H], [44.6, far[0], e], [48, far[1], E.sine], [50.2, far[2], e], [51.4, far[3], E.sine], [53.2, far[4], e], [57.4, far[5], E.sine], [59.6, H, e]])
  const f = (k) => tr(b, [[43, 0], [45, .35, E.sine], [47.8, .35], [49.6, 1, E.sine], [51.6, 1], [53, 0, E.sine]]) * k, hx = at(tr(b, pick([[44, 8.5], [48, 9], [51.4, 9.5], [99, 9.5]], [[44, 5], [48, 5], [51.4, 5.5], [99, 5.5]]))) - CX, hz = at(tr(b, pick([[44, 4], [48, 2.4, E.lin], [51.6, -7, E.lin], [52.4, -7]], [[44, 7.5], [48, 5.4, E.lin], [51.6, -4, E.lin], [52.4, -4]]))) - CY, hy = tr(b, [[48, 0], [50, 190], [51.6, 190], [53, 60], [58, 0]])
  const T = new THREE.Vector3(hx * f(1) + pick(0, tr(b, [[52, 0], [53.2, -95, E.sine], [57.4, -10, E.sine], [58.6, 0]])), hy, hz * f(1)), D = V / 2 / Math.tan(fov * Math.PI / 360), P = new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)); cam.position.copy(T).addScaledVector(P, D); cam.up.set(-Math.cos(ph) * Math.sin(th), Math.sin(ph), -Math.cos(ph) * Math.cos(th)); cam.fov = fov; cam.aspect = W / H; cam.near = Math.max(20, D - 6000); cam.far = D + 9000; cam.lookAt(T); w.scene.fog.near = D + 1900; w.scene.fog.far = D + 4600
  for (let j = Z0; j < Z1; j++) for (let i = X0; i < X1; i++, n++) {
    let h = height(i, j, b); const o = n * 16; if (V < pick(1300, 2100) && b < 53) { const d = Math.hypot(at(i) - CX - cam.position.x, at(j) - CY - cam.position.z), free = clamp((d - 330) / 420); h = lerp(Math.min(h, cam.position.y - 230), h, free * free * (3 - 2 * free)) } M[o] = S; M[o + 5] = h + DEEP; M[o + 10] = S; M[o + 15] = 1; M[o + 12] = at(i) - CX; M[o + 13] = (h - DEEP) / 2; M[o + 14] = at(j) - CY
    const l = lit[i + ',' + j], c = rgb(floorColor(i, j)), g = clamp(step(b, 51.8, 53, E.sine)); let R = c.r, G = c.g, B = c.b; const to = (q, a) => { R = lerp(R, q.r, a); G = lerp(G, q.g, a); B = lerp(B, q.b, a) }
    if (g) to(rgb(l === undefined ? ((i + j) & 1 ? C.cobalt : mix(C.cobalt, '#0A0F6E', .38)) : C.tomato), g); const y = clamp((sec(b - last) - Math.hypot(i - MI, j - MJ) * .028) * 9); if (y) to(rgb(C.butter), y); K[n * 3] = R; K[n * 3 + 1] = G; K[n * 3 + 2] = B
  }
  mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  const q = cubeAt(b); cube.scale.set(S * q.sx, S * q.sy, S * q.sx); cube.rotation.set(0, 0, 0); cube.position.set(q.x - CX, q.y + S * q.sy / 2 - (S - 2) * step(b, 59.35, 59.85), q.z - CY); if (q.r) cube.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(q.t), 0, -Math.sin(q.t)), q.r)
  sun.target.position.copy(T); sun.position.copy(T).addScaledVector(dir, 4200); sun.target.updateMatrixWorld()
}
export function depth(ctx, b) {
  const w = world ??= build(), m = ctx.getTransform(), px = Math.max(160, Math.round(Math.hypot(m.a, m.b) * W / pick(16, 8)) * pick(16, 8)), full = pick(1000, 700), size = px > full ? px : Math.min(640, px * 2), R = H / W, key = px > full ? 'big' : 'small'; let r = w.rs[key]
  if (!r) { r = w.rs[key] = new THREE.WebGLRenderer({ canvas: new OffscreenCanvas(size, size * R), antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setSize(size, size * R, false); r.toneMapping = THREE.NoToneMapping }
  const have = r.domElement.width; if (Math.abs(have - size) > 1 && (key === 'big' || have < size)) r.setSize(size, size * R, false)
  pose(w, b); const [i, n] = globalThis.PART ?? [0, 1], jx = ((i + .5) / n - .5) * .9, jy = (mod(i * .618 + .3, 1) - .5) * .9; w.cam.setViewOffset(have, have * R, jx, jy, have, have * R); w.cam.updateProjectionMatrix(); r.render(w.scene, w.cam); ctx.drawImage(r.domElement, 0, 0, W, H)
}
