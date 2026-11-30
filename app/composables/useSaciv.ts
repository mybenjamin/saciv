import type { MapRenderer, Selection } from '~/lib/renderer'
import { LENSES, type LensId } from '~/lib/world'
import type { ProvKey } from '~/data/content'

// The renderer is a plain class instance; keep it out of Vue's deep reactivity.
const renderer = shallowRef<MapRenderer | null>(null)

export interface Tip { x: number; y: number; title: string; body?: string }

export function useSaciv() {
  const lens = useState<LensId>('lens', () => 'terrain')
  const showRes = useState('showRes', () => true)
  const selected = useState<Selection>('selected', () => null)
  const tip = useState<Tip | null>('tip', () => null)
  const helpOpen = useState('helpOpen', () => false)
  const almanacOpen = useState('almanacOpen', () => false)
  const searchOpen = useState('searchOpen', () => false)

  function openCity(id: string, fly = false) {
    selected.value = { kind: 'city', id }
    if (fly) renderer.value?.flyToCity(id, true)
  }
  function openProv(k: ProvKey, fly = false) {
    selected.value = { kind: 'prov', id: k }
    if (fly) renderer.value?.flyToProv(k)
  }
  function closePanel() { selected.value = null }
  function cycleLens(dir: 1 | -1) {
    const i = LENSES.findIndex(l => l.id === lens.value)
    lens.value = LENSES[(i + dir + LENSES.length) % LENSES.length]!.id
  }

  return { renderer, lens, showRes, selected, tip, helpOpen, almanacOpen, searchOpen, openCity, openProv, closePanel, cycleLens }
}
