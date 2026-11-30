<script setup lang="ts">
import { CITIES, PROV, WONDERS, RES, RTYPES, NATION } from '~/data/content'
import { fmt, fmtFull, KX } from '~/lib/world'

const props = defineProps<{ id: string }>()
const { openProv } = useSaciv()

const c = computed(() => CITIES.find(x => x.id === props.id)!)
const p = computed(() => PROV[c.value.prov])
const growth = computed(() => c.value.p11 ? (c.value.pop / c.value.p11 - 1) * 100 : null)
const near = computed(() => {
  const d = (lon: number, lat: number) => Math.hypot((lon - c.value.lon) * KX, lat - c.value.lat) < 0.7
  return [
    ...WONDERS.filter(w => d(w.lon, w.lat)).map(w => `✦ ${w.name}`),
    ...RES.filter(r => d(r[1], r[2])).map(r => `${RTYPES[r[0]]!.g} ${r[3]}`),
  ]
})
</script>

<template>
  <div>
    <div class="text-[10.5px] uppercase tracking-[0.14em] text-muted">City view · {{ c.muni }}</div>
    <div class="mt-2 mb-4 flex items-center gap-3.5">
      <HexBadge :color="p.color" :label="fmt(c.pop)" />
      <div>
        <h2 class="font-display text-2xl leading-tight tracking-wide text-gold-hi text-balance">
          {{ c.cap ? '★ ' : '' }}{{ c.name }}
        </h2>
        <div class="mt-0.5 text-[12.5px] text-muted">{{ p.name }}</div>
        <UBadge class="mt-1.5" color="info" variant="subtle" size="sm" :label="`${c.ic} ${c.type}`" />
      </div>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <StatTile label="Population" :value="(c.approx ? '≈ ' : '') + fmtFull(c.pop)">
        <template v-if="growth !== null">
          <span :class="growth >= 0 ? 'text-good' : 'text-bad'">{{ growth >= 0 ? '▲' : '▼' }} {{ Math.abs(growth).toFixed(0) }}%</span> since 2011
        </template>
        <template v-else>Census 2022, rounded</template>
      </StatTile>
      <StatTile v-if="c.gdp" label="Share of GDP" :value="`≈ ${c.gdp}%`">
        ≈ ${{ Math.round(c.gdp / 100 * NATION.gdpUSD / 1e9) }}B of national output
      </StatTile>
      <StatTile v-else label="Share of province" :value="`${(c.pop / p.pop * 100).toFixed(0)}%`">
        of {{ p.name }}'s people
      </StatTile>
      <StatTile label="Rank" :value="`#${c.rank}`">by population, of {{ CITIES.length }} on this map</StatTile>
      <StatTile label="Province jobless" :value="`≈ ${p.unemp}%`">official rate, {{ p.name }}</StatTile>
    </div>

    <PanelSection title="Chronicle">
      <p class="text-[13.5px] leading-relaxed text-toned">{{ c.blurb }}</p>
    </PanelSection>
    <PanelSection title="Economy">
      <div class="flex flex-wrap gap-1.5">
        <UBadge v-for="i in c.ind" :key="i" color="neutral" variant="outline" :label="i" class="rounded-full" />
      </div>
    </PanelSection>
    <PanelSection v-if="near.length" title="Nearby">
      <div class="flex flex-wrap gap-1.5">
        <UBadge v-for="n in near" :key="n" color="neutral" variant="soft" :label="n" class="rounded-full" />
      </div>
    </PanelSection>
    <PanelSection title="Province">
      <UButton
        block
        color="neutral"
        variant="ghost"
        class="justify-between"
        trailing-icon="i-lucide-chevron-right"
        @click="openProv(c.prov, true)"
      >
        {{ p.name }}<span class="ms-auto text-xs text-muted">capital {{ p.capital }}</span>
      </UButton>
    </PanelSection>
  </div>
</template>
