<script setup lang="ts">
import { LENSES } from '~/lib/world'

const { lens, showRes, selected } = useSaciv()
</script>

<template>
  <!-- slides left of the info panel (max-w-100) while it is open -->
  <nav
    aria-label="Map lenses"
    :class="selected && 'md:right-103'"
    class="absolute right-3 bottom-3 z-10 transition-[right] duration-200 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-1.5 rounded-lg border border-gold/40 bg-[#0d1726e6] p-1.5"
  >
    <UTooltip text="Show or hide resources" :kbds="['R']">
      <UButton
        icon="i-lucide-gem"
        size="sm"
        :color="showRes ? 'primary' : 'neutral'"
        :variant="showRes ? 'subtle' : 'outline'"
        :aria-pressed="showRes"
        @click="showRes = !showRes"
      >
        Resources
      </UButton>
    </UTooltip>
    <UFieldGroup size="sm">
      <UButton
        v-for="l in LENSES"
        :key="l.id"
        :icon="l.icon"
        :color="lens === l.id ? 'primary' : 'neutral'"
        :variant="lens === l.id ? 'solid' : 'outline'"
        :aria-pressed="lens === l.id"
        @click="lens = l.id"
      >
        <span class="hidden sm:inline">{{ l.label }}</span>
      </UButton>
    </UFieldGroup>
  </nav>
</template>
