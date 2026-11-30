<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import { CITIES, PROV, WONDERS, type ProvKey } from '~/data/content'
import { fmt } from '~/lib/world'

const { searchOpen, renderer, tip, openCity, openProv } = useSaciv()

function done() { searchOpen.value = false }

const groups: CommandPaletteGroup<CommandPaletteItem>[] = [
  {
    id: 'cities',
    label: 'Cities',
    items: [...CITIES].sort((a, b) => b.pop - a.pop).map(c => ({
      label: c.name,
      suffix: `${PROV[c.prov].name} · ${fmt(c.pop)}`,
      icon: c.cap ? 'i-lucide-star' : 'i-lucide-building-2',
      onSelect: () => { done(); openCity(c.id, true) },
    })),
  },
  {
    id: 'provinces',
    label: 'Provinces',
    items: (Object.keys(PROV) as ProvKey[]).map(k => ({
      label: PROV[k].name,
      suffix: `capital ${PROV[k].capital}`,
      icon: 'i-lucide-map',
      onSelect: () => { done(); openProv(k, true) },
    })),
  },
  {
    id: 'landmarks',
    label: 'Landmarks',
    items: WONDERS.map(w => ({
      label: w.name,
      icon: 'i-lucide-sparkle',
      onSelect: () => {
        done()
        const r = renderer.value
        if (!r) return
        r.flyToLonLat(w.lon, w.lat)
        setTimeout(() => {
          const [x, y] = r.screenOf(w.lon, w.lat)
          tip.value = { x, y, title: `✦ ${w.name}`, body: w.blurb }
        }, 700)
      },
    })),
  },
]
</script>

<template>
  <UModal v-model:open="searchOpen" title="Search" description="Cities, provinces and landmarks" :ui="{ content: 'sm:max-w-lg' }">
    <template #content>
      <UCommandPalette
        :groups="groups"
        placeholder="Search cities, provinces, landmarks…"
        close
        class="h-96"
        @update:open="searchOpen = $event"
      />
    </template>
  </UModal>
</template>
