<script setup lang="ts">
import { PROV } from '~/data/content'
import { BIOMES, seq, diverge, rgb, INC_MIN, INC_MAX, UN_MIN, UN_MAX, type RGB } from '~/lib/world'

const { lens, selected } = useSaciv()
const grad = (f: (t: number) => RGB) => `linear-gradient(90deg,${[0, 0.25, 0.5, 0.75, 1].map(t => rgb(f(t))).join(',')})`
const terrainKeys = ['desert', 'succulent', 'karoo', 'fynbos', 'forest', 'thicket', 'grass', 'drygrass', 'savanna', 'lowveld', 'subtrop']

const legend = computed(() => {
  switch (lens.value) {
    case 'terrain': return { title: 'Terrain', swatches: terrainKeys.map(k => ({ c: BIOMES[k]!.c, n: BIOMES[k]!.name })), note: 'Biomes and ranges are hand-drawn approximations.' }
    case 'prov': return { title: 'Provinces', swatches: Object.values(PROV).map(p => ({ c: p.color, n: p.name })) }
    case 'pop': return { title: 'Population density', bar: grad(seq), ends: ['sparse', 'dense'], note: 'Modelled: Census 2022 city and province totals spread across hexes. Not measured per hex.' }
    case 'income': return { title: 'GDP per person', bar: grad(seq), ends: [`$${INC_MIN / 1e3}K`, `$${INC_MAX / 1e3}K`], note: 'By province: share of national GDP ÷ Census 2022 population, in US$.' }
    case 'jobs': return { title: 'Unemployment', bar: grad(diverge), ends: [`${UN_MIN}%`, `${UN_MAX}%`], note: 'Official (narrow) rate by province, ≈ 2024, rounded.' }
  }
  return null
})
</script>

<template>
  <UCard
    v-if="legend"
    :class="selected && 'md:right-103'"
    class="absolute right-3 bottom-17 z-10 hidden w-64 bg-[#0d1726e6] ring-gold/40 transition-[right] duration-200 md:block"
    :ui="{ body: 'p-3 sm:p-3' }"
  >
    <h4 class="mb-2 font-display text-xs font-bold uppercase tracking-widest text-gold-hi">
      {{ legend.title }}
    </h4>
    <div v-if="legend.swatches" class="grid grid-cols-2 gap-x-2.5 gap-y-1 text-xs">
      <span v-for="s in legend.swatches" :key="s.n" class="flex items-center gap-1.5">
        <b class="size-2.5 flex-none rounded-xs" :style="{ background: s.c }" />{{ s.n }}
      </span>
    </div>
    <template v-if="legend.bar">
      <div class="my-1 h-2.5 rounded-sm" :style="{ background: legend.bar }" />
      <div class="flex justify-between text-xs tabular-nums text-muted">
        <span>{{ legend.ends![0] }}</span><span>{{ legend.ends![1] }}</span>
      </div>
    </template>
    <p v-if="legend.note" class="mt-2 text-xs leading-snug text-muted">
      {{ legend.note }}
    </p>
  </UCard>
</template>
