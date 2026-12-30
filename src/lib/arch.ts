/** The house arch: a pointed arch with cusped lobes, drawn at any size. */
export function archPath(cx: number, base: number, w: number, h: number) {
  const rise = Math.min(h, w * 0.62)
  const spring = base - h + rise
  const at = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180
    return [-Math.cos(a) * (w / 2), spring - Math.sin(a) * rise * 0.9]
  }
  const left = [0, 24, 47, 68].map(at)
  const f = (n: number) => n.toFixed(3)
  const arc = (a: [number, number], b: [number, number]) => {
    const r = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.56
    return `A${f(r)} ${f(r)} 0 0 1 ${f(cx + b[0])} ${f(b[1])}`
  }
  const right = [...left].reverse().map(([x, y]) => [-x, y] as [number, number])
  const top = base - h
  const [lx, ly] = left[3]
  let d = `M${f(cx - w / 2)} ${f(base)}L${f(cx + left[0][0])} ${f(left[0][1])}`
  for (let i = 0; i < 3; i++) d += arc(left[i], left[i + 1])
  d += `Q${f(cx + lx * 0.25)} ${f(ly - rise * 0.06)} ${f(cx)} ${f(top)}`
  d += `Q${f(cx - lx * 0.25)} ${f(ly - rise * 0.06)} ${f(cx + right[0][0])} ${f(right[0][1])}`
  for (let i = 0; i < 3; i++) d += arc(right[i], right[i + 1])
  return d + `L${f(cx + w / 2)} ${f(base)}Z`
}

/** CSS mask that crops any element to the arch, for a given height to width ratio. */
export function archMask(ratio: number) {
  const h = 100 * ratio
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 ${h}' preserveAspectRatio='none'><path d='${archPath(50, h, 100, h)}'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat`
}
