import { frameLoop } from './ambient'

/**
 * Redraws photographs as vertical lines that swell and taper with brightness, like an engraving.
 * After the Savarra reference: averaged columns, levels per layer, and bars that draw themselves in
 * when the levels move from "nothing" to their final values.
 */
export type Layer = {
  src: string | HTMLCanvasElement
  /** Rectangle in fractions of the canvas. `ratio` (w / h) sets the height from the width instead. */
  x: number; y: number; w: number; h?: number; ratio?: number
  grid: [number, number]
  /** Black and white points. Bars are widest at bp and vanish at wp; bp > wp inverts. */
  bp: number; wp: number
  gamma?: number; flipX?: boolean
  /** Softens the rectangle's edges: left, top, right, bottom, in fractions. */
  feather?: [number, number, number, number]
  /** Lower part closes into solid bars. */
  melt?: number
  /** 0 draws nothing, 1 draws the layer in full. */
  draw?: number
  live?: boolean
}
type Internal = Layer & { tex?: WebGLTexture; img?: HTMLImageElement | HTMLCanvasElement; small?: HTMLCanvasElement; aspect?: number }

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `precision highp float;
uniform sampler2D t;uniform vec2 res;uniform vec4 rect;uniform vec2 grid;uniform vec3 lev;uniform vec4 feather;uniform float melt,draw,flip;uniform vec3 ink;
void main(){
  vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  vec2 lc=(q-rect.xy)/rect.zw;
  if(lc.x<0.||lc.y<0.||lc.x>=1.||lc.y>=1.)discard;
  vec2 cell=(floor(lc*grid)+.5)/grid;
  vec2 uv=vec2(flip>.5?1.-cell.x:cell.x,lc.y);
  vec3 c=pow(texture2D(t,uv).rgb,vec3(lev.z));
  float v=dot(c,vec3(1./3.))*255.;
  float br=clamp((v-lev.x)/(lev.y-lev.x),0.,1.);
  float e=smoothstep(0.,max(feather.x,1e-4),cell.x)*smoothstep(0.,max(feather.y,1e-4),lc.y)*smoothstep(0.,max(feather.z,1e-4),1.-cell.x)*smoothstep(0.,max(feather.w,1e-4),1.-lc.y);
  float bar=(1.-br)*e;
  bar=max(bar,smoothstep(1.-melt,1.,lc.y)*step(.0001,melt));
  float n=fract(sin(floor(lc.x*grid.x)*12.9898)*43758.5453);
  bar*=smoothstep(n*.6,n*.6+.4,draw);
  if(bar<.03)discard;
  float d=abs(fract(lc.x*grid.x)-.5);
  float px=grid.x/rect.z;
  float a=1.-smoothstep(bar*.52-px*.5,bar*.52+px*.5,d);
  if(a<=0.)discard;
  gl_FragColor=vec4(ink*a,a);
}`

export function slat(canvas: HTMLCanvasElement, layers: Layer[], ink: string, onFrame?: (dt: number, t: number) => void) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return { layers, destroy() {} }
  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const u = (n: string) => gl.getUniformLocation(prog, n)
  const U = { res: u('res'), rect: u('rect'), grid: u('grid'), lev: u('lev'), feather: u('feather'), melt: u('melt'), draw: u('draw'), flip: u('flip'), ink: u('ink') }
  gl.uniform3f(U.ink, ...([1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16) / 255) as [number, number, number]))
  const items = layers as Internal[]

  /** Averages the source down to three samples per cell, cropped to cover the layer's rectangle. */
  const upload = (l: Internal, aspect: number) => {
    const s = l.img!
    const iw = s instanceof HTMLImageElement ? s.naturalWidth : s.width, ih = s instanceof HTMLImageElement ? s.naturalHeight : s.height
    l.small ??= document.createElement('canvas')
    l.small.width = l.grid[0] * 3; l.small.height = l.grid[1]
    const c = l.small.getContext('2d')!
    c.imageSmoothingQuality = 'high'; c.fillStyle = '#000'; c.fillRect(0, 0, l.small.width, l.small.height)
    const cw = Math.min(iw, ih * aspect), ch = cw / aspect
    c.drawImage(s, (iw - cw) / 2, (ih - ch) / 2, cw, ch, 0, 0, l.small.width, l.small.height)
    l.tex ??= gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, l.tex)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l.small)
    l.aspect = aspect
  }

  let loaded = false
  const load = () => {
    loaded = true
    for (const l of items) {
      if (typeof l.src !== 'string') { l.img = l.src; continue }
      const i = new Image(); i.src = l.src; i.decode().then(() => { l.img = i }, () => {})
    }
  }
  const stop = frameLoop(canvas, (dt, t) => {
    if (!loaded) load()
    const dpr = Math.min(1.5, devicePixelRatio), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr)
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    onFrame?.(dt, t)
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.res, w, h)
    for (const l of items) {
      if (!l.img || l.draw === 0) continue
      const lw = l.w * w, lh = l.ratio ? lw / l.ratio : (l.h ?? 1) * h, aspect = lw / lh
      if (!l.tex || l.live || Math.abs(aspect / l.aspect! - 1) > 0.02) upload(l, aspect)
      gl.bindTexture(gl.TEXTURE_2D, l.tex!)
      gl.uniform4f(U.rect, l.x * w, l.y * h, lw, lh); gl.uniform2f(U.grid, ...l.grid); gl.uniform3f(U.lev, l.bp, l.wp, l.gamma ?? 1)
      gl.uniform4f(U.feather, ...(l.feather ?? [0, 0, 0, 0])); gl.uniform1f(U.melt, l.melt ?? 0); gl.uniform1f(U.draw, l.draw ?? 1); gl.uniform1f(U.flip, l.flipX ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }, '20% 0px')
  return { layers, destroy() { stop(); items.forEach((l) => { if (l.tex) gl.deleteTexture(l.tex); l.tex = undefined }); gl.deleteProgram(prog) } }
}

/** A small flock drawn on black, wings beating, for the slat scenes. */
export function flock() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 240
  const g = c.getContext('2d')!
  const birds = [[90, 150, 1], [160, 100, 0.8], [235, 128, 1.15], [300, 74, 0.7], [360, 140, 0.9], [420, 96, 0.65]]
  const paint = (t: number) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 480, 240); g.fillStyle = '#fff'
    birds.forEach(([x, y, s], i) => {
      const f = Math.sin(t * 7 + i * 1.7), up = -f * 24 * s, by = y - f * 3
      g.beginPath(); g.moveTo(x - 34 * s, by + up); g.quadraticCurveTo(x - 14 * s, by - 9 * s + up * 0.4, x, by - 5 * s)
      g.quadraticCurveTo(x + 14 * s, by - 9 * s + up * 0.4, x + 34 * s, by + up); g.quadraticCurveTo(x + 12 * s, by + 5 * s + up * 0.2, x, by + 7 * s)
      g.quadraticCurveTo(x - 12 * s, by + 5 * s + up * 0.2, x - 34 * s, by + up); g.fill()
    })
  }
  paint(0)
  return { canvas: c, paint }
}
