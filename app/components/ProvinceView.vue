<script setup lang="ts">
import { CITIES, PROV, NATION, type ProvKey } from '~/data/content'
import { fmt, fmtFull, gdpPP, unempColor } from '~/lib/world'

const props = defineProps<{ id: ProvKey }>()
const { openCity } = useSaciv()

const p = computed(() => PROV[props.id])
const cities = computed(() => CITIES.filter(c => c.prov === props.id).sort((a, b) => b.pop - a.pop))
const rank = (key: 'pop' | 'area' | 'gdp') => (Object.keys(PROV) as ProvKey[]).sort((a, b) => PROV[b][key] - PROV[a][key]).indexOf(props.id) + 1
const gpp = computed(() => gdpPP(props.id))
</script>

<template>
  <div>
    <div class="text-[10.5px] uppercase tracking-[0.14em] text-muted">Province · capital {{ p.capital }}</div>
    <div class="mt-2 mb-4 flex items-center gap-3.5">
      <HexBadge :color="p.color" :label="fmt(p.pop)" />
      <div>
        <h2 class="font-display text-2xl leading-tight tracking-wide text-gold-hi">{{ p.name }}</h2>
        <div class="mt-0.5 text-[12.5px] text-muted">Most spoken home language: {{ p.lang }}</div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <StatTile label="Population" :value="fmtFull(p.pop)">#{{ rank('pop') }} of 9 · {{ (p.pop / NATION.pop * 100).toFixed(1) }}% of SA</StatTile>
      <StatTile label="Area" :value="`${fmtFull(p.area)} km²`">#{{ rank('area') }} of 9 · {{ (p.pop / p.area).toFixed(0) }} people/km²</StatTile>
      <StatTile label="Share of GDP" :value="`≈ ${p.gdp}%`">#{{ rank('gdp') }} of 9</StatTile>
      <StatTile label="GDP per person" :value="`≈ $${(gpp / 1e3).toFixed(1)}K`">national ≈ ${{ (NATION.gdpUSD / NATION.pop / 1e3).toFixed(1) }}K</StatTile>
    </div>

    <div class="mt-2 rounded-md border border-default bg-elevated p-2.5">
      <div class="text-[10.5px] uppercase tracking-widest text-muted">Unemployment (official)</div>
      <div class="mt-0.5 text-xl font-bold tabular-nums" :class="p.unemp > 33 ? 'text-bad' : p.unemp < 28 ? 'text-good' : ''">≈ {{ p.unemp }}%</div>
      <UProgress
        :model-value="p.unemp"
        :max="50"
        size="sm"
        class="mt-1.5"
        :ui="{ indicator: 'bg-(--meter)' }"
        :style="{ '--meter': unempColor(p.unemp) }"
      />
      <div class="mt-1 text-xs text-muted">scale 0–50%</div>
    </div>

    <PanelSection title="Chronicle">
      <p class="text-[13.5px] leading-relaxed text-toned">{{ p.blurb }}</p>
    </PanelSection>
    <PanelSection title="Cities on the map">
      <div class="flex flex-col">
        <UButton
          v-for="c in cities"
          :key="c.id"
          block
          color="neutral"
          variant="ghost"
          class="justify-between border-b border-default/60 rounded-none"
          @click="openCity(c.id, true)"
        >
          {{ c.cap ? '★ ' : '' }}{{ c.name }}
          <span class="ms-auto text-xs tabular-nums text-muted">{{ c.approx ? '≈ ' : '' }}{{ fmt(c.pop) }} ›</span>
        </UButton>
      </div>
    </PanelSection>
  </div>
</template>
