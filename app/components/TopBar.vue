<script setup lang="ts">
import { NATION } from '~/data/content'
import { fmt, fmtFull } from '~/lib/world'

const { helpOpen, almanacOpen, searchOpen } = useSaciv()

const stats = [
  { icon: 'i-lucide-users', value: fmt(NATION.pop), tip: `Population, Census 2022: ${fmtFull(NATION.pop)}` },
  { icon: 'i-lucide-coins', value: `$${Math.round(NATION.gdpUSD / 1e9)}B`, tip: 'GDP ≈ US$400 billion (2024)' },
  { icon: 'i-lucide-wallet', value: `$${(NATION.gdpUSD / NATION.pop / 1e3).toFixed(1)}K`, tip: 'GDP per person ≈ US$6,400' },
  { icon: 'i-lucide-factory', value: '33%', tip: 'Official unemployment rate ≈ 32–33% (Stats SA QLFS, 2024–25)', opt: true },
  { icon: 'i-lucide-map', value: '9', tip: 'Provinces', opt: true },
  { icon: 'i-lucide-languages', value: '12', tip: 'Official languages (South African Sign Language added in 2023)', opt: true },
  { icon: 'i-lucide-landmark', value: '3', tip: 'Capitals: Pretoria (executive), Cape Town (legislative), Bloemfontein (judicial)', opt: true },
]
</script>

<template>
  <header class="absolute inset-x-0 top-0 z-20 flex h-12 items-center gap-3 border-b border-gold/35 bg-linear-to-b from-[#0d1726f2] to-[#0d1726d9] px-3 shadow-lg shadow-black/50">
    <UTooltip text="saciv: South Africa as a strategy game">
      <div class="grid size-7 flex-none place-items-center rounded-full border-[1.5px] border-gold bg-[radial-gradient(circle_at_35%_30%,#2f6fb0,#173a66)] text-sm text-gold-hi">
        ✦
      </div>
    </UTooltip>
    <span class="hidden font-display text-sm font-bold tracking-[0.2em] text-gold-hi md:block">SACIV</span>

    <div class="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto [scrollbar-width:none]">
      <UTooltip v-for="s in stats" :key="s.icon" :text="s.tip">
        <span class="items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold tabular-nums" :class="s.opt ? 'hidden sm:flex' : 'flex'">
          <UIcon :name="s.icon" class="size-4 text-gold" />{{ s.value }}
        </span>
      </UTooltip>
    </div>

    <UButton
      icon="i-lucide-search"
      color="neutral"
      variant="outline"
      class="w-10 sm:w-48 justify-start rounded-full text-muted"
      aria-label="Search cities, provinces and landmarks"
      @click="searchOpen = true"
    >
      <span class="hidden sm:inline">Search</span>
      <template #trailing>
        <UKbd value="/" class="ms-auto hidden sm:inline-flex" />
      </template>
    </UButton>
    <UTooltip text="Almanac: sources and notes">
      <UButton icon="i-lucide-book-open" color="neutral" variant="soft" aria-label="Almanac" @click="almanacOpen = true" />
    </UTooltip>
    <UTooltip text="Controls" :kbds="['?']">
      <UButton icon="i-lucide-circle-help" color="neutral" variant="soft" aria-label="Controls" @click="helpOpen = true" />
    </UTooltip>
  </header>
</template>
