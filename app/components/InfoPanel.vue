<script setup lang="ts">
import type { ProvKey } from '~/data/content'

const { selected, closePanel } = useSaciv()
const open = computed({
  get: () => !!selected.value,
  set: (v) => { if (!v) closePanel() },
})
</script>

<template>
  <!-- Non-modal so the map stays interactive: clicking another city or province swaps the content. -->
  <USlideover
    v-model:open="open"
    :modal="false"
    :overlay="false"
    :dismissible="false"
    side="right"
    title="Details"
    :ui="{
      content: 'top-12 h-[calc(100%-3rem)] max-w-100 sm:max-w-100 border-l-2 border-gold/50 bg-linear-to-b from-[#141d2d] to-[#0f1624] shadow-2xl shadow-black/60',
      header: 'absolute end-0 top-0 z-10 border-none p-3 sm:p-3',
      title: 'sr-only',
      body: 'p-4.5 sm:p-4.5',
    }"
  >
    <template #body>
      <CityView v-if="selected?.kind === 'city'" :id="selected.id" />
      <ProvinceView v-else-if="selected?.kind === 'prov'" :id="(selected.id as ProvKey)" />
    </template>
  </USlideover>
</template>
