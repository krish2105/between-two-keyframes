// Draws every frame several times across its open shutter and averages the light, like a camera would.
import { draw } from './film.js'
import { W, H } from './kit.js'
const Q = new URLSearchParams(location.search), K = +(Q.get('k') ?? 1), SUB = +(Q.get('sub') ?? 8), FPS = +(Q.get('fps') ?? 60), OPEN = .55, w = W * K, h = H * K
const flat = new OffscreenCanvas(w, h), ctx = flat.getContext('2d', { alpha: false }), out = document.getElementById('out'); out.width = w; out.height = h
const gl = out.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend')
const prog = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D a;uniform float n,f;\n' + fs]]) { const c = gl.createShader(t); gl.shaderSource(c, s); gl.compileShader(c); if (!gl.getShaderParameter(c, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(c)); gl.attachShader(p, c) } gl.linkProgram(p); return p }
const add = prog('void main(){o=vec4(texture(a,uv).rgb*n,1.);}')
const show = prog(`float r(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture(a,vec2(uv.x,uv.y)).rgb;c=mix(12.92*c,1.055*pow(max(c,vec3(0)),vec3(1./2.4))-.055,step(.0031308,c));vec2 g=floor(gl_FragCoord.xy/${K.toFixed(2)})+f*17.;float z=r(g)+r(g+91.7)-1.;o=vec4(c+z*.011,1.);}`)
const tex = (i, F, T, W2 = w, H2 = h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, i, W2, H2, 0, F, T, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }
const src = tex(gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE), sum = tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sum, 0); gl.viewport(0, 0, w, h); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
const run = (p, t, n, f) => { gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1f(gl.getUniformLocation(p, 'n'), n); gl.uniform1f(gl.getUniformLocation(p, 'f'), f); gl.drawArrays(gl.TRIANGLES, 0, 3) }
export function frame(f, sub = SUB) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT)
  for (let i = 0; i < sub; i++) { ctx.setTransform(K, 0, 0, K, 0, 0); globalThis.PART = [i, sub]; draw(ctx, (f + (i + .5) / sub * OPEN) / FPS); gl.bindTexture(gl.TEXTURE_2D, src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, flat); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); run(add, src, 1 / sub, 0); gl.disable(gl.BLEND) }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); run(show, sum, 1, f)
}
window.frame = frame
window.film = async (from, to, sub) => {                                            // five frames travel at a time; the receiver puts them back in order
  const way = new Set(); let bad
  for (let f = from; f < to && !bad; f++) {
    frame(f, sub); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
    const p = fetch('/frame?' + f, { method: 'POST', body: new Blob([px]) }).then((r) => { if (!r.ok) bad = 'sink ' + r.status }, (e) => { bad = String(e) }).finally(() => way.delete(p)); way.add(p); while (way.size >= 5) await Promise.race(way)
  }
  await Promise.all(way); if (bad) throw Error(bad)
}
window.still = async (f, sub, s = .25) => { frame(f, sub); const c = new OffscreenCanvas(W * s, H * s), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(out, 0, 0, W * s, H * s); const b = await c.convertToBlob(); const r = new Uint8Array(await b.arrayBuffer()); let o = ''; for (let i = 0; i < r.length; i += 32768) o += String.fromCharCode(...r.subarray(i, i + 32768)); return btoa(o) }
window.ready = true
