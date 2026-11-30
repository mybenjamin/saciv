// The world model: projection, hex grid, terrain classification and lens colouring.
// Pure data, no DOM. Built once on first import.
import { SA, LANDMASK, LESOTHO, ESWATINI, PROVPOLY, PROV_ORDER, ESCARP_E, ESCARP_W, FOLD, MINOR, type Line } from '~/data/geography'
import { PROV, CITIES, NATION, type ProvKey } from '~/data/content'

export type RGB = [number, number, number]
export type LensId = 'terrain' | 'prov' | 'pop' | 'income' | 'jobs'
export type Country = 'ZA' | 'LS' | 'SZ' | 'NA' | 'BW' | 'ZW' | 'MZ'

// ---------------------------------------------------------------- projection & grid
export const LON0 = 15, LAT0 = -21.4, K = 150, KX = Math.cos(29 * Math.PI / 180)
export const proj = (lon: number, lat: number): [number, number] => [(lon - LON0) * K * KX, (LAT0 - lat) * K]
export const unproj = (x: number, y: number): [number, number] => [x / (K * KX) + LON0, LAT0 - y / K]
export const WW = (34.2 - LON0) * K * KX, WH = (LAT0 + 35.6) * K
export const R = 10.5, HW = Math.sqrt(3) * R, VS = 1.5 * R
export const COLS = Math.ceil(WW / HW) + 1, ROWS = Math.ceil(WH / VS) + 1

// ---------------------------------------------------------------- helpers
export function inPoly(p: [number, number], poly: Line) {
  const [x, y] = p
  let ins = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins
  }
  return ins
}
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay
  let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(ax + t * dx - px, ay + t * dy - py)
}
function lineDist(lon: number, lat: number, pts: Line) {
  let d = 1e9
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!, b = pts[i + 1]!
    d = Math.min(d, segDist(lon * KX, lat, a[0] * KX, a[1], b[0] * KX, b[1]))
  }
  return d
}
export function hash(x: number, y: number, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 2147483647)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967295
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x: number, y: number, s: number) {
  let t = 0, a = 0.5, f = 1
  for (let i = 0; i < 4; i++) { t += a * vnoise(x * f, y * f, s + i * 17); f *= 2; a *= 0.5 }
  return t / 0.9375
}
export const hexRGB = (h: string): RGB => {
  h = h.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const rgb = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
export const shade = (c: RGB, f: number) => f > 0 ? mix(c, [255, 255, 255], f) : mix(c, [0, 0, 0], -f)
export const fmt = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n)
export const fmtFull = (n: number) => n.toLocaleString('en-ZA')

// ---------------------------------------------------------------- biomes
export const BIOMES: Record<string, { c: string; name: string; rgb: RGB }> = Object.fromEntries(Object.entries({
  desert: { c: '#c98a52', name: 'Kalahari dunes' }, namib: { c: '#cf9a62', name: 'Desert' },
  succulent: { c: '#b5a179', name: 'Succulent Karoo' }, karoo: { c: '#c1a978', name: 'Nama Karoo' },
  fynbos: { c: '#8b9a62', name: 'Fynbos' }, forest: { c: '#3d6a3c', name: 'Afromontane forest' },
  thicket: { c: '#6e8650', name: 'Albany thicket' }, grass: { c: '#a7b45e', name: 'Highveld grassland' },
  drygrass: { c: '#bbb16c', name: 'Dry grassland' }, savanna: { c: '#919e4c', name: 'Bushveld savanna' },
  lowveld: { c: '#6c8b41', name: 'Lowveld savanna' }, subtrop: { c: '#579046', name: 'Subtropical coast' },
}).map(([k, v]) => [k, { ...v, rgb: hexRGB(v.c) }]))

function classify(lon: number, lat: number) {
  const n = fbm(lon * 1.6, lat * 1.6, 3), n2 = fbm(lon * 1.6 + 40, lat * 1.6 + 11, 7), n3 = fbm(lon * 4, lat * 4, 13)
  const L = lon + (n - 0.5) * 0.7, A = lat + (n2 - 0.5) * 0.55
  let b: string
  if (L < 17.6 && A > -28.8) b = 'namib'
  else if (A > -24.6 && L < 26) b = L < 22.3 ? 'desert' : 'savanna'
  else if (A > -28.3 && L < 23.3) b = 'desert'
  else if (L < 18.8 && A > -31.6) b = 'succulent'
  else if ((A < -33.0 && L < 21.0) || (A < -33.7 && L < 22.4) || (L < 19.7 && A < -31.8)) b = 'fynbos'
  else if (A < -33.72 && L >= 22.4 && L < 24.1) b = 'forest'
  else if (A < -33.25 && L >= 21 && L < 24) b = 'karoo'
  else if (L < 24.3 && A < -28.4) b = 'karoo'
  else if (L < 25.8 && A < -30.5 && A > -33) b = 'karoo'
  else if (A < -32.6 && L < 27.3) b = 'thicket'
  else if (L > 30.15 && A < -27.4) b = 'subtrop'
  else if (A > -25.7 || (L > 30.7 && A > -26.3) || (L > 31.2 && A > -27.4)) b = L > 30.7 ? 'lowveld' : 'savanna'
  else if (L < 25.4) b = 'drygrass'
  else b = 'grass'
  // elevation: 0 flat, 1 hills, 2 mountains
  let elev = 0
  const dE = lineDist(lon, lat, ESCARP_E), dW = lineDist(lon, lat, ESCARP_W)
  let dF = 1e9; for (const f of FOLD) dF = Math.min(dF, lineDist(lon, lat, f))
  let dM = 1e9; for (const f of MINOR) dM = Math.min(dM, lineDist(lon, lat, f))
  const les = inPoly([lon, lat], LESOTHO)
  if (les) elev = n3 > 0.3 ? 2 : 1
  if (dE < 0.13 + 0.1 * n3) elev = 2; else if (dE < 0.32 + 0.1 * n3) elev = Math.max(elev, 1)
  if (dW < 0.08 + 0.08 * n3) elev = Math.max(elev, n3 > 0.6 ? 2 : 1); else if (dW < 0.2) elev = Math.max(elev, n3 > 0.7 ? 1 : 0)
  if (dF < 0.07 + 0.05 * n3) elev = 2; else if (dF < 0.17) elev = Math.max(elev, 1)
  if (dM < 0.12) elev = Math.max(elev, 1)
  if (elev === 0 && n3 > 0.8 && b !== 'desert' && b !== 'namib') elev = 1
  const snow = elev === 2 && (les || (dE < 0.25 && lat < -28.4 && lat > -31.2 && n3 > 0.45))
  if (les && b !== 'grass') b = 'grass'
  return { b, elev, snow }
}
function countryOf(lon: number, lat: number): Country | null {
  if (!inPoly([lon, lat], LANDMASK)) return null
  if (inPoly([lon, lat], LESOTHO)) return 'LS'
  if (inPoly([lon, lat], ESWATINI)) return 'SZ'
  if (inPoly([lon, lat], SA)) return 'ZA'
  if (lon < 20 || (lon < 21 && lat > -22)) return 'NA'
  if (lat > -22.35 && lon > 29.1 && lon < 32.4) return 'ZW'
  if (lon > 31.3) return 'MZ'
  return 'BW'
}
function provOf(lon: number, lat: number): ProvKey {
  for (const k of PROV_ORDER) if (inPoly([lon, lat], PROVPOLY[k]!)) return k as ProvKey
  return 'EC'
}
export const COUNTRY_NAMES: Record<Exclude<Country, 'ZA'>, string> = {
  NA: 'Namibia', BW: 'Botswana', ZW: 'Zimbabwe', MZ: 'Mozambique', LS: 'Lesotho', SZ: 'Eswatini',
}

// ---------------------------------------------------------------- hex grid
export interface Hex {
  c: number; r: number; x: number; y: number; lon: number; lat: number
  country: Country | null; land: boolean; rnd: number; rnd2: number
  b: string; elev: number; snow: boolean; prov: ProvKey
  od: number; coast: boolean; popd: number
}
export const idx = (c: number, r: number) => (c < 0 || r < 0 || c >= COLS || r >= ROWS) ? -1 : r * COLS + c
// neighbour offsets (odd-r): E, SE, SW, W, NW, NE
export function nbrs(c: number, r: number): [number, number][] {
  const o = r & 1
  return [[c + 1, r], [c + o, r + 1], [c - 1 + o, r + 1], [c - 1, r], [c - 1 + o, r - 1], [c + o, r - 1]]
}

export const HEX: Hex[] = new Array(COLS * ROWS)
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
  const x = HW * (c + 0.5 * (r & 1)), y = VS * r
  const [lon, lat] = unproj(x, y)
  const country = countryOf(lon, lat)
  const h = { c, r, x, y, lon, lat, country, land: !!country, rnd: hash(c, r, 99), rnd2: hash(c, r, 5), od: 0, coast: false, popd: 0 } as Hex
  if (country) {
    Object.assign(h, classify(lon, lat))
    if (country === 'ZA') h.prov = provOf(lon, lat)
  }
  HEX[r * COLS + c] = h
}

// distance-to-land for sea shading, and a subtropical coastal belt in KZN & EC
{
  let frontier: Hex[] = []
  for (const h of HEX) { h.od = h.land ? 0 : 99; if (h.land) frontier.push(h) }
  for (let d = 1; d <= 4; d++) {
    const nf: Hex[] = []
    for (const h of frontier) for (const [c, r] of nbrs(h.c, h.r)) {
      const i = idx(c, r); if (i < 0) continue
      const g = HEX[i]!; if (g.od > d) { g.od = d; nf.push(g) }
    }
    frontier = nf
  }
  for (const h of HEX) {
    if (!h.land) continue
    h.coast = nbrs(h.c, h.r).some(([c, r]) => { const i = idx(c, r); return i >= 0 && !HEX[i]!.land })
    if (h.coast && h.lon > 27.5 && h.lat < -26.8 && h.elev < 2 && (h.b === 'grass' || h.b === 'thicket')) h.b = 'subtrop'
  }
}
export const SA_HEX = HEX.filter(h => h.country === 'ZA')

// modelled population per hex: city kernels + rural remainder weighted by biome
{
  const cityPop = {} as Record<ProvKey, number>
  const provCount = {} as Record<ProvKey, number>
  for (const k in PROV) { cityPop[k as ProvKey] = 0; provCount[k as ProvKey] = 0 }
  CITIES.forEach(c => { cityPop[c.prov] += c.pop })
  SA_HEX.forEach(h => { provCount[h.prov]++ })
  for (const h of SA_HEX) {
    let v = 0
    for (const c of CITIES) {
      const sig = 0.12 + 0.05 * Math.sqrt(c.pop / 1e6)
      const d2 = ((h.lon - c.lon) * KX) ** 2 + (h.lat - c.lat) ** 2
      v += c.pop * Math.exp(-d2 / (2 * sig * sig)) / (2 * Math.PI * sig * sig)
    }
    const rural = Math.max(0, PROV[h.prov].pop - cityPop[h.prov]) / provCount[h.prov]
    const w = ['desert', 'namib', 'karoo', 'succulent'].includes(h.b) ? 0.25 : ['subtrop', 'lowveld', 'savanna'].includes(h.b) ? 1.6 : 1
    h.popd = v * 0.0121 + rural * w * (0.6 + 0.8 * h.rnd) // ≈0.0121 deg² per hex
  }
}

// label anchors
export const PROV_LABEL = {} as Record<ProvKey, [number, number]>
for (const k in PROV) {
  let sx = 0, sy = 0, n = 0
  SA_HEX.forEach(h => { if (h.prov === k) { sx += h.lon; sy += h.lat; n++ } })
  PROV_LABEL[k as ProvKey] = [sx / n, sy / n]
}
Object.assign(PROV_LABEL, {
  GP: [28.2, -26.0], WC: [20.6, -33.15], KZN: [30.6, -28.4], EC: [26.4, -32.3],
  NC: [21.2, -29.9], MP: [30.0, -25.95], LP: [29.0, -23.45],
})

// ---------------------------------------------------------------- lenses
export const LENSES: { id: LensId; label: string; icon: string }[] = [
  { id: 'terrain', label: 'Terrain', icon: 'i-lucide-mountain' },
  { id: 'prov', label: 'Provinces', icon: 'i-lucide-map' },
  { id: 'pop', label: 'Population', icon: 'i-lucide-users' },
  { id: 'income', label: 'Income', icon: 'i-lucide-banknote' },
  { id: 'jobs', label: 'Unemployment', icon: 'i-lucide-briefcase' },
]
const SEQ: RGB[] = [[24, 38, 64], [44, 92, 120], [86, 160, 120], [214, 206, 96], [250, 236, 170]]
export function seq(t: number) {
  t = Math.max(0, Math.min(1, t))
  const s = t * (SEQ.length - 1), i = Math.min(SEQ.length - 2, Math.floor(s))
  return mix(SEQ[i]!, SEQ[i + 1]!, s - i)
}
const DIV: RGB[] = [[70, 140, 90], [214, 206, 120], [200, 90, 70]]
export function diverge(t: number) {
  t = Math.max(0, Math.min(1, t))
  return t < 0.5 ? mix(DIV[0]!, DIV[1]!, t * 2) : mix(DIV[1]!, DIV[2]!, (t - 0.5) * 2)
}
export const gdpPP = (k: ProvKey) => PROV[k].gdp / 100 * NATION.gdpUSD / PROV[k].pop
export const INC_MIN = 4000, INC_MAX = 9000, UN_MIN = 20, UN_MAX = 42
export function lensColor(lens: LensId, h: Hex): RGB | null {
  if (lens === 'prov') return hexRGB(PROV[h.prov].color)
  if (lens === 'pop') return seq((Math.log10(Math.max(1, h.popd)) - 1.5) / 4.2)
  if (lens === 'income') return seq((gdpPP(h.prov) - INC_MIN) / (INC_MAX - INC_MIN))
  if (lens === 'jobs') return diverge((PROV[h.prov].unemp - UN_MIN) / (UN_MAX - UN_MIN))
  return null
}
export const unempColor = (u: number) => rgb(diverge((u - UN_MIN) / (UN_MAX - UN_MIN)))
