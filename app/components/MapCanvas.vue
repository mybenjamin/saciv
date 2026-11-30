<script setup lang="ts">
import { MapRenderer } from '~/lib/renderer'

const { renderer, lens, showRes, selected, tip, openCity, openProv, closePanel } = useSaciv()
const map = useTemplateRef<HTMLCanvasElement>('map')
const mini = useTemplateRef<HTMLCanvasElement>('mini')
const tipEl = useTemplateRef<HTMLDivElement>('tipEl')
const tipPos = ref({ left: 0, top: 0 })

onMounted(() => {
  const r = new MapRenderer(map.value!, mini.value!, {
    city: id => openCity(id),
    province: k => openProv(k),
    empty: () => closePanel(),
    tip: t => { tip.value = t },
  })
  r.lens = lens.value
  r.showRes = showRes.value
  renderer.value = r
  // canvas text needs the web fonts; redraw once they are in
  document.fonts?.ready.then(() => r.dirty())
})
onBeforeUnmount(() => { renderer.value?.destroy(); renderer.value = null })

watch(lens, v => renderer.value?.setLens(v))
watch(showRes, v => renderer.value?.setShowRes(v))
watch(selected, v => renderer.value?.setSelected(v), { deep: true })

// keep the tooltip on screen
watch(tip, async (t) => {
  if (!t) return
  await nextTick()
  const w = tipEl.value?.offsetWidth ?? 200, h = tipEl.value?.offsetHeight ?? 40
  tipPos.value = { left: Math.min(innerWidth - w - 8, t.x + 14), top: Math.min(innerHeight - h - 8, t.y + 14) }
})
</script>

<template>
  <canvas
    ref="map"
    class="absolute inset-0 size-full touch-none cursor-grab [&.dragging]:cursor-grabbing"
    aria-label="Hex map of South Africa"
  />
  <canvas
    ref="mini"
    class="absolute z-10 left-3 bottom-20 sm:bottom-3 w-32 h-27 sm:w-50 sm:h-42 cursor-pointer rounded-md border border-gold bg-[#0f2236] shadow-xl shadow-black/60"
    aria-label="Minimap: click or drag to jump"
  />
  <div
    v-if="tip"
    ref="tipEl"
    class="pointer-events-none fixed z-30 max-w-60 rounded-md border border-gold bg-[#0b1220f0] px-2.5 py-1.5 text-xs leading-snug"
    :style="{ left: tipPos.left + 'px', top: tipPos.top + 'px' }"
  >
    <div class="font-semibold text-highlighted">{{ tip.title }}</div>
    <div v-if="tip.body" class="text-muted">{{ tip.body }}</div>
  </div>
</template>
