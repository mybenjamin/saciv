<script setup lang="ts">
import { CITIES, WONDERS, RES } from '~/data/content'
import { SA_HEX, fmt } from '~/lib/world'

const { almanacOpen } = useSaciv()
</script>

<template>
  <UModal v-model:open="almanacOpen" title="Almanac" :ui="{ title: 'font-display text-gold-hi tracking-wider text-lg', content: 'sm:max-w-2xl' }">
    <template #body>
      <div class="text-[13.5px] leading-relaxed text-toned">
        <p>
          South Africa drawn as a turn-based strategy map: about {{ fmt(SA_HEX.length) }} hexes, 9 provinces,
          {{ CITIES.length }} cities, {{ WONDERS.length }} landmarks and {{ RES.length }} resource sites.
          Inspired by Andrej Karpathy's
          <ULink to="https://karpathy.ai/usaciv/" target="_blank" class="text-gold-hi underline">usaciv</ULink>.
        </p>
        <PanelSection title="Sources">
          <ul class="list-disc space-y-1 ps-4.5">
            <li>Population: Stats SA Census 2022 (provincial and municipal totals). City figures are for the whole municipality, so "Durban" means eThekwini. Figures marked ≈ are rounded.</li>
            <li>Growth since 2011: Census 2011 municipal totals.</li>
            <li>Provincial GDP shares: Stats SA regional GDP estimates, about 2022. National GDP about US$400 billion (2024, IMF / World Bank).</li>
            <li>Unemployment: Stats SA Quarterly Labour Force Survey, official definition, about 2024, rounded to whole percentages.</li>
            <li>Metro GDP shares are commonly cited approximations.</li>
          </ul>
        </PanelSection>
        <PanelSection title="What is approximate">
          <ul class="list-disc space-y-1 ps-4.5">
            <li>Borders, coastline, rivers, roads and mountain ranges were hand-traced from coordinates, so expect errors of a few hexes.</li>
            <li>The population lens is modelled from city and province totals, not measured per hex.</li>
            <li>Check numbers against the sources before quoting them.</li>
          </ul>
        </PanelSection>
      </div>
    </template>
  </UModal>
</template>
