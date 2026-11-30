<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="mt-5 first:mt-0">
    <h3 class="mb-2 border-b border-default pb-1.5 font-display text-sm font-bold uppercase tracking-widest text-gold">
      {{ title }}
    </h3>
    <slot />
  </section>
</template>
