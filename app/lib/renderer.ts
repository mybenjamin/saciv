// Canvas renderer and camera for the hex map. Framework-agnostic: the Vue layer
// passes state in through setters and hears about clicks/hover through callbacks.
import { ROADS, RIVERS } from '~/data/geography'
import { PROV, CITIES, WONDERS, RES, RTYPES, type ProvKey } from '~/data/content'
import {
  HEX, SA_HEX, BIOMES, COUNTRY_NAMES, PROV_LABEL, R, HW, VS, COLS, ROWS, WW, WH,
  proj, idx, nbrs, hash, mix, rgb, shade, hexRGB, fmt, gdpPP, lensColor,
  type Hex, type LensId, type RGB,
} from './world'

export type Selection = { kind: 'city' | 'prov'; id: string } | null
export interface RendererEvents {
  city(id: string): void
  province(k: ProvKey): void
  empty(): void
  tip(t: { x: number; y: number; title: string; body?: string } | null): void
}
type Hit = { kind: 'city' | 'res' | 'wonder'; id?: string; x0: number; y0: number; x1: number; y1: number; title?: string; body?: string }

const SEA_DEEP: RGB = [18, 44, 70]
const SEA: RGB[] = [[52, 118, 146], [40, 98, 128], [31, 80, 110], [24, 63, 92]]
const DISPLAY = 'Cinzel, "Trajan Pro", Georgia, serif'
const BODY = 'Inter, "Segoe UI", sans-serif'
const COUNTRY_LABEL: [string, number, number][] = [['NAMIBIA', 17.6, -25.0], ['BOTSWANA', 23.5, -23.6], ['ZIMBABWE', 30.6, -21.0], ['MOZAMBIQUE', 33.4, -23.0], ['LESOTHO', 28.25, -29.6], ['ESWATINI', 31.45, -26.55]]
const BAKE_SCALE = 1.5

type Ctx = CanvasRenderingContext2D

function hexPath(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) }
  ctx.closePath()
}
const corner = (x: number, y: number, i: number): [number, number] => { const a = Math.PI / 180 * (60 * i - 30); return [x + R * Math.cos(a), y + R * Math.sin(a)] }
const regionKey = (h: Hex) => !h.land ? 'sea' : h.country === 'ZA' ? 'ZA:' + h.prov : h.country

function drawDecor(ctx: Ctx, h: Hex, alpha: number) {
  const { x, y, rnd: r, rnd2: r2, b } = h
  ctx.save(); ctx.globalAlpha = alpha
  if (h.elev === 2) {
    const peaks = r > 0.5 ? 2 : 1
    for (let i = 0; i < peaks; i++) {
      const ox = peaks === 2 ? (i ? 3.6 : -3.4) : (r2 - 0.5) * 3, oy = peaks === 2 ? (i ? 1.8 : -0.4) : 0, s = peaks === 2 ? (i ? 0.75 : 1) : 1.1
      const w = 6.2 * s, ht = 8 * s, bx = x + ox, by = y + oy + 3.5
      ctx.beginPath(); ctx.moveTo(bx - w, by); ctx.lineTo(bx, by - ht); ctx.lineTo(bx + w, by); ctx.closePath(); ctx.fillStyle = '#857c6c'; ctx.fill()
      ctx.beginPath(); ctx.moveTo(bx, by - ht); ctx.lineTo(bx + w, by); ctx.lineTo(bx + w * 0.15, by); ctx.closePath(); ctx.fillStyle = '#5f574b'; ctx.fill()
      ctx.beginPath()
      if (h.snow) {
        ctx.moveTo(bx - w * 0.36, by - ht * 0.64); ctx.lineTo(bx, by - ht); ctx.lineTo(bx + w * 0.36, by - ht * 0.64); ctx.lineTo(bx + w * 0.12, by - ht * 0.55); ctx.lineTo(bx - w * 0.08, by - ht * 0.66); ctx.fillStyle = '#f2f4f6'
      } else {
        ctx.moveTo(bx - w * 0.25, by - ht * 0.7); ctx.lineTo(bx, by - ht); ctx.lineTo(bx + w * 0.2, by - ht * 0.72); ctx.fillStyle = '#a49a87'
      }
      ctx.closePath(); ctx.fill()
    }
  } else if (h.elev === 1) {
    ctx.strokeStyle = 'rgba(60,50,30,0.55)'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(255,255,255,0.08)'
    for (const [ox, oy, s] of [[-3, 1.5, 4.2], [3.2, 3, 3.2]] as const) { ctx.beginPath(); ctx.arc(x + ox, y + oy, s, Math.PI, 0); ctx.fill(); ctx.stroke() }
  }
  if (h.elev < 2) {
    if (b === 'forest' || (b === 'subtrop' && r > 0.35)) {
      const n = b === 'forest' ? 4 : 2
      for (let i = 0; i < n; i++) {
        const a = i * 2.1 + r * 6, d = i ? 4 : 0, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.7 + (h.elev ? -3 : 0)
        ctx.fillStyle = b === 'forest' ? '#24482a' : '#2f6a34'; ctx.beginPath(); ctx.arc(tx, ty, 2.8, 0, 7); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(tx - 0.8, ty - 0.9, 1.2, 0, 7); ctx.fill()
      }
    } else if ((b === 'savanna' || b === 'lowveld') && r > 0.25 && h.elev === 0) {
      const n = b === 'lowveld' ? 2 : 1
      for (let i = 0; i < n; i++) {
        const tx = x + (i ? 3.5 : -2) + (r2 - 0.5) * 2, ty = y + (i ? 2.5 : -1)
        ctx.strokeStyle = '#4a3b22'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(tx, ty + 3); ctx.lineTo(tx, ty - 0.5); ctx.stroke()
        ctx.fillStyle = b === 'lowveld' ? '#33552a' : '#4d6330'; ctx.beginPath(); ctx.ellipse(tx, ty - 1.2, 3.6, 1.5, 0, 0, 7); ctx.fill()
      }
    } else if ((b === 'desert' || b === 'namib') && r > 0.2 && h.elev === 0) {
      ctx.strokeStyle = 'rgba(140,80,40,0.65)'; ctx.lineWidth = 1
      for (const [ox, oy] of [[-2.5, -1.5], [2.5, 2.5]] as const) { ctx.beginPath(); ctx.arc(x + ox, y + oy + 3, 4, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke() }
    } else if ((b === 'karoo' || b === 'succulent') && r > 0.35 && h.elev === 0) {
      ctx.fillStyle = b === 'karoo' ? '#7d7046' : '#6f7a4c'
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + (hash(h.c, h.r, i) - 0.5) * 10, y + (hash(h.c, h.r, i + 7) - 0.5) * 8, 1.2, 0, 7); ctx.fill() }
    } else if ((b === 'grass' || b === 'drygrass') && r > 0.45 && h.elev === 0) {
      ctx.strokeStyle = b === 'grass' ? '#6f7d34' : '#8a8040'; ctx.lineWidth = 0.8
      for (const [ox, oy] of [[-3, 0], [2.5, 2.5]] as const) {
        ctx.beginPath(); ctx.moveTo(x + ox - 1.6, y + oy - 2.2); ctx.lineTo(x + ox, y + oy + 1); ctx.lineTo(x + ox + 1.6, y + oy - 2.2)
        ctx.moveTo(x + ox, y + oy + 1); ctx.lineTo(x + ox, y + oy - 2.8); ctx.stroke()
      }
    } else if (b === 'fynbos' && r > 0.3 && h.elev === 0) {
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#55633a'; ctx.beginPath(); ctx.arc(x + (hash(h.c, h.r, i) - 0.5) * 10, y + (hash(h.c, h.r, i + 3) - 0.5) * 8, 1.7, 0, 7); ctx.fill() }
      if (r2 > 0.5) { ctx.fillStyle = '#e58aa6'; ctx.beginPath(); ctx.arc(x + 1, y - 1, 1.4, 0, 7); ctx.fill() }
    } else if (b === 'thicket' && r > 0.3 && h.elev === 0) {
      ctx.fillStyle = '#45602f'
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + (i - 1) * 3.5, y + (i % 2) * 2, 2, 0, 7); ctx.fill() }
    }
  }
  ctx.restore()
}

function drawHex(ctx: Ctx, h: Hex, lens: LensId) {
  if (!h.land) {
    const col = h.od <= 4 ? SEA[h.od - 1]! : SEA_DEEP
    hexPath(ctx, h.x, h.y, R + 0.35); ctx.fillStyle = rgb(shade(col, (h.rnd - 0.5) * 0.06)); ctx.fill()
    if (h.od <= 2) { ctx.strokeStyle = 'rgba(180,220,235,0.08)'; ctx.lineWidth = 0.6; ctx.stroke() }
    return
  }
  let col = BIOMES[h.b]!.rgb
  if (h.elev === 2) col = mix(col, [132, 124, 108], 0.55); else if (h.elev === 1) col = shade(col, -0.08)
  col = shade(col, (h.rnd - 0.5) * 0.1)
  const lc = h.country === 'ZA' ? lensColor(lens, h) : null
  if (lc) col = mix(col, lc, 0.72)
  hexPath(ctx, h.x, h.y, R + 0.35); ctx.fillStyle = rgb(col); ctx.fill()
  hexPath(ctx, h.x, h.y, R - 0.2); ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 0.6; ctx.stroke()
  drawDecor(ctx, h, lc ? 0.45 : 1)
  if (h.country !== 'ZA') {
    hexPath(ctx, h.x, h.y, R + 0.4)
    ctx.fillStyle = h.country === 'LS' || h.country === 'SZ' ? 'rgba(14,22,36,0.38)' : 'rgba(14,22,36,0.55)'; ctx.fill()
  }
}

function drawBorders(ctx: Ctx, list: Hex[]) {
  const prov: [number, number][] = [], nat: [number, number][] = [], coast: [number, number][] = [], foreign: [number, number][] = []
  for (const h of list) {
    if (!h.land) continue
    const nb = nbrs(h.c, h.r)
    for (let d = 0; d < 6; d++) {
      const i = idx(nb[d]![0], nb[d]![1]); if (i < 0) continue
      const g = HEX[i]!
      const a = corner(h.x, h.y, d), b = corner(h.x, h.y, (d + 1) % 6)
      if (!g.land) { coast.push(a, b); continue }
      if (d > 2 || regionKey(g) === regionKey(h)) continue
      const za1 = h.country === 'ZA', za2 = g.country === 'ZA'
      if (za1 && za2) prov.push(a, b); else if (za1 || za2) nat.push(a, b); else foreign.push(a, b)
    }
  }
  const stroke = (segs: [number, number][], style: string, w: number, dash: number[] = []) => {
    if (!segs.length) return
    ctx.beginPath()
    for (let i = 0; i < segs.length; i += 2) { ctx.moveTo(segs[i]![0], segs[i]![1]); ctx.lineTo(segs[i + 1]![0], segs[i + 1]![1]) }
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([])
  }
  stroke(coast, 'rgba(236,226,196,0.5)', 1.1)
  stroke(foreign, 'rgba(200,190,160,0.35)', 1, [3, 3])
  stroke(prov, 'rgba(20,16,8,0.45)', 2.6)
  stroke(prov, 'rgba(244,228,176,0.75)', 1.1, [4, 3])
  stroke(nat, 'rgba(20,16,8,0.55)', 4)
  stroke(nat, '#e5c36e', 1.8)
}
function polyline(ctx: Ctx, pts: [number, number][]) {
  ctx.beginPath()
  pts.forEach((p, i) => { const [x, y] = proj(p[0], p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
}
function drawLines(ctx: Ctx) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  for (const rd of ROADS) {
    polyline(ctx, rd.pts); ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 2.2; ctx.stroke()
    ctx.strokeStyle = 'rgba(232,214,170,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([])
  }
  for (const rv of RIVERS) {
    polyline(ctx, rv.pts); ctx.strokeStyle = 'rgba(20,50,80,0.5)'; ctx.lineWidth = rv.w + 1.2; ctx.stroke()
    ctx.strokeStyle = '#5aa3cf'; ctx.lineWidth = rv.w; ctx.stroke()
  }
}
function drawWorld(ctx: Ctx, list: Hex[], lens: LensId) {
  for (const h of list) drawHex(ctx, h, lens)
  drawLines(ctx)
  drawBorders(ctx, list)
}

export class MapRenderer {
  private ctx: Ctx
  private mctx: Ctx
  private off = document.createElement('canvas')
  private miniBase = document.createElement('canvas')
  private W = 0; private H = 0; private DPR = 1
  cam = { x: 0, y: 0, z: 1 }
  fitZ = 1
  private inited = false
  private needs = false
  private hits: Hit[] = []
  private anim = 0
  private pointers = new Map<number, [number, number]>()
  private dragStart: { x: number; y: number; cx: number; cy: number } | null = null
  private moved = false
  private pinch: { d: number; z: number } | null = null
  private cleanup: (() => void)[] = []

  lens: LensId = 'terrain'
  showRes = true
  selected: Selection = null

  constructor(private cv: HTMLCanvasElement, private mini: HTMLCanvasElement, private ev: RendererEvents) {
    this.ctx = cv.getContext('2d')!
    this.mctx = mini.getContext('2d')!
    this.off.width = Math.ceil(WW * BAKE_SCALE); this.off.height = Math.ceil(WH * BAKE_SCALE)
    this.bind()
    this.resize()
    this.bake()
  }

  // ---------------------------------------------------------------- state from Vue
  setLens(l: LensId) { if (l !== this.lens) { this.lens = l; this.bake() } }
  setShowRes(v: boolean) { this.showRes = v; this.dirty() }
  setSelected(s: Selection) { this.selected = s; this.dirty() }

  // ---------------------------------------------------------------- baking
  private bake() {
    const o = this.off.getContext('2d')!
    o.setTransform(1, 0, 0, 1, 0, 0); o.fillStyle = rgb(SEA_DEEP); o.fillRect(0, 0, this.off.width, this.off.height)
    o.setTransform(BAKE_SCALE, 0, 0, BAKE_SCALE, 0, 0); drawWorld(o, HEX, this.lens)
    this.bakeMini(); this.dirty()
  }
  private bakeMini() {
    const dpr = devicePixelRatio || 1
    this.mini.width = this.mini.clientWidth * dpr; this.mini.height = this.mini.clientHeight * dpr
    this.miniBase.width = this.mini.width; this.miniBase.height = this.mini.height
    this.miniBase.getContext('2d')!.drawImage(this.off, 0, 0, this.miniBase.width, this.miniBase.height)
  }

  // ---------------------------------------------------------------- camera
  resize = () => {
    this.DPR = Math.min(2, devicePixelRatio || 1)
    this.W = this.cv.clientWidth; this.H = this.cv.clientHeight
    this.cv.width = this.W * this.DPR; this.cv.height = this.H * this.DPR
    const [x0, y0] = proj(16.3, -22.0), [x1, y1] = proj(33.0, -35.0)
    this.fitZ = Math.min((this.W - 40) / (x1 - x0), (this.H - 150) / (y1 - y0))
    if (!this.inited) { this.cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 10, z: this.fitZ }; this.inited = true }
    if (this.miniBase.width) this.bakeMini()
    this.dirty()
  }
  w2s = (x: number, y: number): [number, number] => [(x - this.cam.x) * this.cam.z + this.W / 2, (y - this.cam.y) * this.cam.z + this.H / 2]
  s2w = (x: number, y: number): [number, number] => [(x - this.W / 2) / this.cam.z + this.cam.x, (y - this.H / 2) / this.cam.z + this.cam.y]
  private clamp() {
    const c = this.cam
    c.z = Math.max(this.fitZ * 0.7, Math.min(this.fitZ * 14, c.z))
    c.x = Math.max(0, Math.min(WW, c.x)); c.y = Math.max(0, Math.min(WH, c.y))
  }
  zoomAt(sx: number, sy: number, f: number) {
    const [wx, wy] = this.s2w(sx, sy)
    this.cam.z *= f; this.clamp()
    const [nx, ny] = this.s2w(sx, sy)
    this.cam.x += wx - nx; this.cam.y += wy - ny; this.clamp(); this.dirty()
  }
  zoomCenter(f: number) { this.zoomAt(this.W / 2, this.H / 2, f) }
  pan(dx: number, dy: number) { this.cam.x += dx * 120 / this.cam.z; this.cam.y += dy * 120 / this.cam.z; this.clamp(); this.dirty() }
  flyTo(x: number, y: number, z: number) {
    const from = { ...this.cam }, t0 = performance.now()
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 650
    cancelAnimationFrame(this.anim)
    const step = (t: number) => {
      let k = Math.min(1, (t - t0) / dur)
      k = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      this.cam.x = from.x + (x - from.x) * k; this.cam.y = from.y + (y - from.y) * k
      this.cam.z = Math.exp(Math.log(from.z) + (Math.log(z) - Math.log(from.z)) * k)
      this.clamp(); this.dirty()
      if (k < 1) this.anim = requestAnimationFrame(step)
    }
    this.anim = requestAnimationFrame(step)
  }
  flyToCity(id: string, panelOpen: boolean) {
    const c = CITIES.find(x => x.id === id); if (!c) return
    const [x, y] = proj(c.lon, c.lat), z = Math.max(this.cam.z, this.fitZ * 3)
    this.flyTo(x + (panelOpen && this.W > 700 ? 200 / z : 0), y, z)
  }
  flyToProv(k: ProvKey) {
    const [x, y] = proj(...PROV_LABEL[k])
    this.flyTo(x, y, Math.max(this.fitZ * 1.6, Math.min(this.cam.z, this.fitZ * 2.5)))
  }
  flyToLonLat(lon: number, lat: number, zf = 4) { const [x, y] = proj(lon, lat); this.flyTo(x, y, this.fitZ * zf) }
  screenOf(lon: number, lat: number) { return this.w2s(...proj(lon, lat)) }

  // ---------------------------------------------------------------- render loop
  dirty() { if (!this.needs) { this.needs = true; requestAnimationFrame(this.render) } }
  private render = () => {
    this.needs = false
    const { ctx, cam, W, H, DPR } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = rgb(SEA_DEEP); ctx.fillRect(0, 0, this.cv.width, this.cv.height)
    const vector = cam.z * DPR > BAKE_SCALE * 1.15
    ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (W / 2 - cam.x * cam.z), DPR * (H / 2 - cam.y * cam.z))
    const [ax, ay] = this.s2w(0, 0), [bx, by] = this.s2w(W, H)
    if (!vector) {
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(this.off, 0, 0, this.off.width, this.off.height, 0, 0, WW, WH)
    } else {
      const c0 = Math.max(0, Math.floor(ax / HW) - 1), c1 = Math.min(COLS - 1, Math.ceil(bx / HW) + 1)
      const r0 = Math.max(0, Math.floor(ay / VS) - 1), r1 = Math.min(ROWS - 1, Math.ceil(by / VS) + 1)
      const list: Hex[] = []
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) list.push(HEX[r * COLS + c]!)
      drawWorld(ctx, list, this.lens)
    }
    const sel = this.selected
    if (sel?.kind === 'prov') {
      ctx.save(); ctx.fillStyle = 'rgba(255,230,150,0.10)'
      for (const h of SA_HEX) {
        if (h.prov !== sel.id || h.x < ax - R || h.x > bx + R || h.y < ay - R || h.y > by + R) continue
        hexPath(ctx, h.x, h.y, R + 0.4); ctx.fill()
      }
      ctx.restore()
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
    this.hits = []
    this.drawLabels()
    if (this.showRes) this.drawResources()
    this.drawWonders()
    this.drawCities()
    this.drawMini()
  }

  private spaced(text: string, size: number, weight: string, color: string, x: number, y: number, stroke = false) {
    const ctx = this.ctx
    ctx.save(); ctx.font = `${weight} ${size}px ${DISPLAY}`
    if ('letterSpacing' in ctx) ctx.letterSpacing = (size * 0.28) + 'px'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,14,22,0.5)'; ctx.strokeText(text, x, y) }
    ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore()
  }
  private drawLabels() {
    const z = this.cam.z / this.fitZ
    const size = Math.max(11, Math.min(30, 13 * Math.sqrt(z)))
    for (const k of Object.keys(PROV) as ProvKey[]) {
      if (k === 'GP' && z < 2.2) continue
      const [x, y] = this.screenOf(...PROV_LABEL[k])
      this.spaced(PROV[k].name.toUpperCase(), k === 'GP' ? size * 0.6 : size, '700', 'rgba(250,240,210,0.62)', x, y, true)
    }
    for (const [n, lon, lat] of COUNTRY_LABEL) {
      const [x, y] = this.screenOf(lon, lat), small = n === 'LESOTHO' || n === 'ESWATINI'
      this.spaced(n, small ? size * 0.62 : size * 0.8, '600', 'rgba(200,210,225,0.55)', x, y, true)
    }
    const [ax, ay] = this.screenOf(15.6, -33.0), [ix, iy] = this.screenOf(31.2, -33.4)
    this.spaced('ATLANTIC OCEAN', size * 0.75, '600', 'rgba(150,190,220,0.5)', ax, ay)
    this.spaced('INDIAN OCEAN', size * 0.75, '600', 'rgba(150,190,220,0.5)', ix, iy)
  }
  private badge(x: number, y: number, r: number, bg: string, glyph: string, fg?: string) {
    const ctx = this.ctx
    ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 7); ctx.fillStyle = 'rgba(10,14,22,0.7)'; ctx.fill()
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#d8b86a'; ctx.stroke()
    ctx.fillStyle = fg || '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const emoji = /\p{Extended_Pictographic}/u.test(glyph) && glyph !== '☀' && glyph !== '⚛'
    ctx.font = emoji
      ? `${r * 1.15}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`
      : `700 ${glyph.length > 1 ? r * 0.95 : r * 1.15}px ${BODY}`
    ctx.fillText(glyph, x, y + 0.5)
  }
  private drawResources() {
    const z = this.cam.z / this.fitZ; if (z < 0.9) return
    const r = Math.max(7, Math.min(12, 6 + z * 1.6))
    for (const [t, lon, lat, label] of RES) {
      const [x, y] = this.screenOf(lon, lat)
      if (x < -20 || y < -20 || x > this.W + 20 || y > this.H + 20) continue
      const T = RTYPES[t]!
      this.badge(x, y, r, T.bg, T.g, T.fg)
      this.hits.push({ kind: 'res', x0: x - r, y0: y - r, x1: x + r, y1: y + r, title: T.name, body: label })
    }
  }
  private drawWonders() {
    const z = this.cam.z / this.fitZ; if (z < 1.1) return
    const ctx = this.ctx
    for (const w of WONDERS) {
      const [x, y] = this.screenOf(w.lon, w.lat)
      if (x < -80 || y < -20 || x > this.W + 80 || y > this.H + 20) continue
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#1b2333'; ctx.strokeStyle = '#ecd08a'; ctx.lineWidth = 1.4
      ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore()
      ctx.fillStyle = '#ecd08a'; ctx.font = `700 10px ${BODY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', x, y + 0.5)
      if (z > 2) {
        ctx.font = `600 11px ${BODY}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,14,22,0.85)'
        ctx.strokeText(w.name, x, y + 16); ctx.fillStyle = '#f3e6c2'; ctx.fillText(w.name, x, y + 16)
      }
      this.hits.push({ kind: 'wonder', x0: x - 8, y0: y - 8, x1: x + 8, y1: y + 8, title: '✦ ' + w.name, body: w.blurb })
    }
  }
  private roundRect(x: number, y: number, w: number, h: number, r: number) {
    const ctx = this.ctx
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
  }
  private drawCities() {
    const { ctx } = this
    const z = this.cam.z / this.fitZ
    const thr = z < 0.75 ? 700e3 : z < 1.3 ? 300e3 : z < 2.2 ? 120e3 : 0
    const s = Math.max(0.85, Math.min(1.25, 0.8 + z * 0.12))
    const selId = this.selected?.kind === 'city' ? this.selected.id : null
    const placed: number[][] = []
    const list = CITIES.filter(c => c.pop >= thr || c.id === selId)
      .sort((a, b) => Number(b.id === selId) - Number(a.id === selId) || b.pop - a.pop)
    const spacing = (v: string) => { if ('letterSpacing' in ctx) ctx.letterSpacing = v }
    for (const c of list) {
      const [x, y] = this.screenOf(c.lon, c.lat)
      if (x < -150 || x > this.W + 150 || y < -40 || y > this.H + 40) continue
      const h = 18 * s, name = (c.cap ? '★ ' : '') + c.name.toUpperCase()
      ctx.font = `700 ${11 * s}px ${DISPLAY}`; spacing(s + 'px')
      const nw = ctx.measureText(name).width
      ctx.font = `700 ${10 * s}px ${BODY}`; spacing('0px')
      const pt = fmt(c.pop), pw = ctx.measureText(pt).width + 12 * s
      const iw = h, w = pw + nw + 16 * s + iw
      const bx = x - w / 2, by = y - h - 9 * s
      const rect = [bx - 2, by - 2, bx + w + 2, by + h + 2]
      if (placed.some(p => !(rect[2]! < p[0]! || rect[0]! > p[2]! || rect[3]! < p[1]! || rect[1]! > p[3]!))) continue
      placed.push(rect)
      const sel = c.id === selId
      const pc = hexRGB(PROV[c.prov].color)
      // pin
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, by + h); ctx.strokeStyle = '#d8b86a'; ctx.lineWidth = 1.2; ctx.stroke()
      ctx.beginPath(); ctx.arc(x, y, 3.2 * s, 0, 7); ctx.fillStyle = PROV[c.prov].color; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.stroke()
      // body
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2
      this.roundRect(bx, by, w, h, 4 * s)
      const g = ctx.createLinearGradient(0, by, 0, by + h); g.addColorStop(0, '#26324a'); g.addColorStop(1, '#141b2a'); ctx.fillStyle = g; ctx.fill(); ctx.restore()
      this.roundRect(bx, by, w, h, 4 * s); ctx.strokeStyle = sel ? '#fff3c4' : '#c9a45c'; ctx.lineWidth = sel ? 2 : 1.2; ctx.stroke()
      // population chip + icon box
      ctx.save(); this.roundRect(bx, by, w, h, 4 * s); ctx.clip()
      const cg = ctx.createLinearGradient(0, by, 0, by + h); cg.addColorStop(0, rgb(shade(pc, 0.15))); cg.addColorStop(1, rgb(shade(pc, -0.25)))
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + pw + 4 * s, by); ctx.lineTo(bx + pw, by + h); ctx.lineTo(bx, by + h); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(bx + w - iw, by, iw, h); ctx.restore()
      ctx.beginPath(); ctx.moveTo(bx + w - iw, by + 3); ctx.lineTo(bx + w - iw, by + h - 3); ctx.strokeStyle = 'rgba(201,164,92,0.5)'; ctx.lineWidth = 1; ctx.stroke()
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'
      ctx.font = `700 ${10 * s}px ${BODY}`; ctx.fillStyle = '#0c1220'; ctx.fillText(pt, bx + 5 * s, by + h / 2 + 0.5)
      ctx.font = `700 ${11 * s}px ${DISPLAY}`; spacing(s + 'px'); ctx.fillStyle = '#f3e8cb'; ctx.fillText(name, bx + pw + 9 * s, by + h / 2 + 1); spacing('0px')
      ctx.textAlign = 'center'; ctx.font = `700 ${10.5 * s}px "Segoe UI Symbol","Segoe UI",${BODY}`; ctx.fillStyle = '#ecd08a'; ctx.fillText(c.ic, bx + w - iw / 2, by + h / 2 + 0.5)
      this.hits.push({ kind: 'city', id: c.id, x0: bx, y0: by, x1: bx + w, y1: by + h + 10 })
    }
  }
  private drawMini() {
    if (!this.miniBase.width) return
    const m = this.mctx
    m.setTransform(1, 0, 0, 1, 0, 0); m.drawImage(this.miniBase, 0, 0)
    const sx = this.mini.width / WW, sy = this.mini.height / WH
    const [ax, ay] = this.s2w(0, 0), [bx, by] = this.s2w(this.W, this.H)
    m.strokeStyle = '#fff3c4'; m.lineWidth = 1.5 * (devicePixelRatio || 1)
    m.strokeRect(ax * sx, ay * sy, (bx - ax) * sx, (by - ay) * sy)
  }

  // ---------------------------------------------------------------- interaction
  private hitAt(x: number, y: number) {
    for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]!; if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) return h }
    return null
  }
  private hexAt(sx: number, sy: number) {
    const [wx, wy] = this.s2w(sx, sy)
    let best: Hex | null = null, bd = 1e9
    const r = Math.round(wy / VS)
    for (let rr = r - 1; rr <= r + 1; rr++) {
      const c = Math.round(wx / HW - 0.5 * (rr & 1))
      for (let cc = c - 1; cc <= c + 1; cc++) {
        const i = idx(cc, rr); if (i < 0) continue
        const h = HEX[i]!, d = (h.x - wx) ** 2 + (h.y - wy) ** 2
        if (d < bd) { bd = d; best = h }
      }
    }
    return best
  }
  private hoverAt(x: number, y: number) {
    const h = this.hitAt(x, y)
    if (h) { this.cv.style.cursor = 'pointer'; this.ev.tip(h.title ? { x, y, title: h.title, body: h.body } : null); return }
    this.cv.style.cursor = ''
    const hx = this.hexAt(x, y)
    if (!hx?.land) { this.ev.tip(null); return }
    if (hx.country === 'ZA') {
      const p = PROV[hx.prov]
      const terrain = BIOMES[hx.b]!.name + (hx.elev === 2 ? ' · mountains' : hx.elev === 1 ? ' · hills' : '')
      const extra = this.lens === 'pop' ? `≈ ${fmt(Math.round(hx.popd))} people in this hex (modelled)`
        : this.lens === 'income' ? `GDP per person ≈ $${fmt(Math.round(gdpPP(hx.prov)))}`
        : this.lens === 'jobs' ? `Unemployment ≈ ${p.unemp}%` : ''
      this.ev.tip({ x, y, title: p.name, body: [terrain, extra].filter(Boolean).join(' · ') })
    } else {
      this.ev.tip({ x, y, title: COUNTRY_NAMES[hx.country as keyof typeof COUNTRY_NAMES] })
    }
  }
  private clickAt(x: number, y: number) {
    const h = this.hitAt(x, y)
    if (h?.kind === 'city') { this.ev.city(h.id!); return }
    if (h) { this.ev.tip({ x, y, title: h.title!, body: h.body }); return }
    const hx = this.hexAt(x, y)
    if (hx?.country === 'ZA') { this.ev.province(hx.prov); return }
    this.ev.empty()
  }
  private on<K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) {
    el.addEventListener(type, fn as EventListener, opts)
    this.cleanup.push(() => el.removeEventListener(type, fn as EventListener, opts))
  }
  private bind() {
    const cv = this.cv
    this.on(cv, 'pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, [e.clientX, e.clientY])
      if (this.pointers.size === 1) { this.dragStart = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y }; this.moved = false; cv.classList.add('dragging') }
      if (this.pointers.size === 2) { const [a, b] = [...this.pointers.values()] as [[number, number], [number, number]]; this.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: this.cam.z } }
    })
    this.on(cv, 'pointermove', (e) => {
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, [e.clientX, e.clientY])
      if (this.pointers.size === 2 && this.pinch) {
        const [a, b] = [...this.pointers.values()] as [[number, number], [number, number]]
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        this.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (this.pinch.z * d / this.pinch.d) / this.cam.z); this.moved = true; return
      }
      if (this.dragStart && this.pointers.size === 1) {
        const dx = e.clientX - this.dragStart.x, dy = e.clientY - this.dragStart.y
        if (Math.abs(dx) + Math.abs(dy) > 4) this.moved = true
        if (this.moved) { this.cam.x = this.dragStart.cx - dx / this.cam.z; this.cam.y = this.dragStart.cy - dy / this.cam.z; this.clamp(); this.dirty(); this.ev.tip(null) }
        return
      }
      this.hoverAt(e.clientX, e.clientY)
    })
    this.on(cv, 'pointerup', (e) => {
      this.pointers.delete(e.pointerId)
      if (this.pointers.size < 2) this.pinch = null
      if (this.pointers.size === 0) {
        cv.classList.remove('dragging')
        if (this.dragStart && !this.moved) this.clickAt(e.clientX, e.clientY)
        this.dragStart = null
      }
    })
    this.on(cv, 'pointercancel', (e) => { this.pointers.delete(e.pointerId); this.dragStart = null; this.pinch = null; cv.classList.remove('dragging') })
    this.on(cv, 'wheel', (e) => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018))) }, { passive: false })
    this.on(cv, 'dblclick', (e) => this.zoomAt(e.clientX, e.clientY, 1.8))
    this.on(cv, 'pointerleave', () => this.ev.tip(null))
    this.on(this.mini, 'pointerdown', (e) => {
      const go = (ev: PointerEvent) => {
        const r = this.mini.getBoundingClientRect()
        this.cam.x = (ev.clientX - r.left) / r.width * WW; this.cam.y = (ev.clientY - r.top) / r.height * WH; this.clamp(); this.dirty()
      }
      go(e)
      const up = () => { removeEventListener('pointermove', go); removeEventListener('pointerup', up) }
      addEventListener('pointermove', go); addEventListener('pointerup', up)
    })
    this.on(window, 'resize', this.resize)
  }
  destroy() { cancelAnimationFrame(this.anim); this.cleanup.forEach(f => f()) }
}
