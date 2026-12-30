import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { ImageName } from '../data/content'
import { Img, imageUrl } from './Img'
import { Arrow } from './Bits'
import { Say } from './Motion'
import { ambientOn, clamp, frameLoop } from '../lib/ambient'
import { useReducedMotion } from '../lib/hooks'

const names: ImageName[] = ['jharokha', 'corridor', 'blocks', 'chai', 'pool', 'mirrorwork', 'stair', 'garden', 'printing', 'inlay', 'bath', 'court', 'dining-detail', 'water-pavilion', 'balcony', 'library']
const FAR = 78, STEP = 2, HALF = 6, COUNT = 44
const turn = ['l', 'r', 'f', 'l', 'r', 'c', 'l', 'r', 'f', 'r', 'l', 'c'] as const
const fog = [235 / 255, 227 / 255, 214 / 255]

const VS = `#version 300 es
in vec2 p;uniform vec3 c,a,b;uniform vec4 cam;out vec2 uv;out float z;
void main(){vec3 w=c+a*p.x+b*p.y;z=-(w.z-5.);uv=vec2(p.x+.5,.5-p.y);gl_Position=vec4(w.x*cam.x,w.y*cam.y+cam.z*z,z*1.001-.1,z);}`
const FS = `#version 300 es
precision highp float;in vec2 uv;in float z;uniform sampler2D t;uniform vec2 crop;uniform vec3 fog;out vec4 o;
void main(){vec3 c=texture(t,(uv-.5)*crop+.5).rgb;float f=clamp(z/${FAR}.,0.,1.);o=vec4(mix(c,fog,f),1.);}`
type Tile = { s: 'l' | 'r' | 'f' | 'c'; z: number; v: number; a: number; b: number; pic: number; on: boolean }

/** After Weft: photographs lie flat on the walls of a room, rush in once, then drift past for ever. Written in plain WebGL. */
function corridor(canvas: HTMLCanvasElement, boost: () => number) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!gl) return () => {}
  const mk = (t: number, s: string) => { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); return h }
  const pr = gl.createProgram()!; gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (n: string) => gl.getUniformLocation(pr, n), U = { c: u('c'), a: u('a'), b: u('b'), cam: u('cam'), crop: u('crop'), fog: u('fog') }
  gl.uniform3f(U.fog, fog[0], fog[1], fog[2])
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const tex: (WebGLTexture | null)[] = names.map(() => null), shape: number[] = []
  let halfW = 9, spawn = 0, started = 0, gone = 0, loading = false, count = 0, tick = false, over = false
  const queue: [number, ImageBitmap][] = []
  const rand = (a: number, b: number) => a + Math.random() * (b - a)
  const tiles: Tile[] = Array.from({ length: COUNT }, (_, i) => ({ s: 'l', z: -FAR - i * STEP, v: 0, a: 1, b: 1, pic: i % 16, on: false }))

  /** Random surface, size and spot, never overlapping a neighbour on the same surface. */
  const place = (t: Tile) => {
    t.on = false
    const start = spawn++
    for (let k = 0; k < 12; k++) {
      const s = turn[(start + k) % 12], wall = s === 'l' || s === 'r', ext = wall ? HALF : halfW
      for (let n = 0; n < 24; n++) {
        const q = 1 - n * 0.018, bn = (wall ? rand(0.62, 1.05) : rand(0.26, 0.42)) * q
        const b = wall ? bn * HALF : Math.max(bn * halfW, (1.9 * bn) / 0.34), a = b * (wall ? rand(0.78, 1.35) : rand(1.1, 1.45))
        const lim = wall ? 1 - bn / 2 - 0.05 : 0.62, v = rand(-lim, lim)
        if (Math.abs(v) * ext + b / 2 > ext - 0.25) continue
        if (tiles.some((o) => o !== t && o.on && o.s === s && Math.abs(o.z - t.z) < (o.a + a) / 2 + 0.35 && Math.abs(o.v - v) * ext < (o.b + b) / 2 + 0.35)) continue
        Object.assign(t, { s, v, a, b, on: true, pic: (t.pic + 5) % 16 }); return
      }
    }
  }
  const load = () => {
    loading = true
    names.forEach((n, i) => {
      // Decoded away from the page's own thread, so nothing waits while the section scrolls in.
      void fetch(imageUrl(n, innerWidth < 820 ? 640 : 1100)).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(n)))).then((f) => createImageBitmap(f)).then((pic) => { if (over) pic.close(); else queue.push([i, pic]) }).catch(() => { count++ })
    })
  }
  /** One photograph at a time goes to the graphics card, every other frame. */
  const upload = () => {
    const next = (tick = !tick) ? queue.shift() : undefined; if (!next) return
    const [i, pic] = next, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    tex[i] = x; shape[i] = pic.width / pic.height; pic.close(); count++
  }
  const travel = (t: number) => { const c = Math.min(t, 1.1); return 10 * t + ((290 * 1.1) / (6 * Math.LN2)) * (1 - 2 ** ((-6 * c) / 1.1)) }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const size = () => {
    const d = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d)
    if (canvas.width === w && canvas.height === h) return
    canvas.width = w; canvas.height = h; halfW = HALF * Math.max(w / h, 0.55); gl.viewport(0, 0, w, h); tiles.forEach(place)
  }
  const stop = frameLoop(canvas, (dt) => {
    if (!loading) load()
    upload()
    size()
    const visible = canvas.getBoundingClientRect().top < innerHeight * 0.45
    if (count === names.length && (visible || still)) {
      let step = 0
      if (still) { if (!started) { step = 70; started = 1 } }
      else if (started < 1.3 || ambientOn()) { started += dt; const d = travel(started); step = started > 1.3 ? Math.min(1, d - gone) : d - gone; gone = d }
      const b = clamp(boost()); if (!still) step += (b === 1 ? 1 : 1 - 2 ** (-6 * b)) * 40 * dt * (ambientOn() ? 1 : 0)
      for (const t of tiles) t.z += step
      let min = Math.min(...tiles.map((t) => t.z))
      for (const t of tiles.filter((x) => x.z > 5).sort((x, y) => y.z - x.z)) { t.on = false; min -= STEP; t.z = min; place(t) }
    }
    const asp = canvas.width / canvas.height, f = 1 / Math.tan(Math.PI / 8)
    gl.uniform4f(U.cam, f / asp, f, asp < 1 ? 0 : 0.144, 0); gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT)
    for (const t of [...tiles].sort((x, y) => x.z - y.z)) {
      const x = tex[t.pic]; if (!t.on || !x || t.z < -FAR + 5) continue
      const wall = t.s === 'l' || t.s === 'r'
      gl.bindTexture(gl.TEXTURE_2D, x)
      if (wall) { const q = t.s === 'l' ? -1 : 1; gl.uniform3f(U.c, q * halfW, t.v * HALF, t.z); gl.uniform3f(U.a, 0, 0, q * t.a); gl.uniform3f(U.b, 0, t.b, 0) }
      else { const q = t.s === 'f' ? -1 : 1; gl.uniform3f(U.c, t.v * halfW, q * HALF, t.z); gl.uniform3f(U.a, t.b, 0, 0); gl.uniform3f(U.b, 0, 0, q * t.a) }
      const want = wall ? t.a / t.b : t.b / t.a, s = shape[t.pic]
      gl.uniform2f(U.crop, s > want ? want / s : 1, s > want ? 1 : s / want)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
  })
  return () => { over = true; stop(); queue.forEach(([, p]) => p.close()); tex.forEach((x) => gl.deleteTexture(x)); gl.deleteProgram(pr) }
}

export function Weft() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLElement>(null)
  const story = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => corridor(canvas.current!, () => { const r = wrap.current?.getBoundingClientRect(); return r ? -r.top / innerHeight : 0 }), [reduced])
  useEffect(() => {
    if (reduced) return
    const img = story.current!.querySelector('img')!; let raf = 0
    const read = () => { raf = 0; const r = story.current!.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; img.style.transform = `translate3d(0,${((clamp((innerHeight - r.top) / (innerHeight + r.height)) - 0.5) * -14).toFixed(2)}%,0)` }
    const q = () => { raf ||= requestAnimationFrame(read) }
    read(); addEventListener('scroll', q, { passive: true }); return () => { cancelAnimationFrame(raf); removeEventListener('scroll', q) }
  }, [reduced])
  return (
    <section ref={wrap} className="weft" aria-labelledby="weft-title">
      <div className="weft-room">
        <canvas ref={canvas} aria-hidden="true" />
        <Say id="weft-title">{['Kept carefully, to be', 'looked at for years.']}</Say>
        <Link className="weft-badge" to="/gallery">Open the<br />gallery</Link>
      </div>
      <div className="weft-gap" />
      <div ref={story} className="weft-story">
        <Img name="printing" alt="" sizes="100vw" />
        <div className="weft-text">
          <Say>{['Carved, printed and', 'plastered by hand', 'for rooms that last.']}</Say>
          <Link className="btn btn-ivory" to="/about">See the craft <Arrow /></Link>
        </div>
        <Link className="weft-card" to="/gallery"><span>The gallery<br />24 photographs</span><Arrow /><Img name="blocks" alt="" sizes="100px" /></Link>
      </div>
    </section>
  )
}
