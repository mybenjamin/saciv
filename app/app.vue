<script setup lang="ts">
const { renderer, helpOpen, searchOpen, selected, showRes, cycleLens, closePanel } = useSaciv()

const pan = (dx: number, dy: number) => () => renderer.value?.pan(dx, dy)
defineShortcuts({
  '/': () => { searchOpen.value = true },
  meta_k: () => { searchOpen.value = true },
  '?': () => { helpOpen.value = true },
  escape: () => { if (selected.value) closePanel() },
  l: () => cycleLens(1),
  shift_l: () => cycleLens(-1),
  r: () => { showRes.value = !showRes.value },
  w: pan(0, -1), arrowup: pan(0, -1),
  s: pan(0, 1), arrowdown: pan(0, 1),
  a: pan(-1, 0), arrowleft: pan(-1, 0),
  d: pan(1, 0), arrowright: pan(1, 0),
  '=': () => renderer.value?.zoomCenter(1.3),
  '+': () => renderer.value?.zoomCenter(1.3),
  '-': () => renderer.value?.zoomCenter(1 / 1.3),
})
</script>

<template>
  <UApp :tooltip="{ delayDuration: 150 }">
    <main class="fixed inset-0 overflow-hidden">
      <MapCanvas />
      <TopBar />
      <LensBar />
      <MapLegend />
      <InfoPanel />
      <SearchPalette />
      <HelpModal />
      <AlmanacModal />
    </main>
  </UApp>
</template>
