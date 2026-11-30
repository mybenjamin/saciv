<script setup lang="ts">
defineProps<{ label: string; value: string; valueClass?: string }>()
</script>

<template>
  <div class="rounded-md border border-default bg-elevated p-2.5">
    <div class="text-[10.5px] uppercase tracking-widest text-muted">{{ label }}</div>
    <div class="mt-0.5 text-xl font-bold tabular-nums" :class="valueClass">{{ value }}</div>
    <div class="mt-0.5 text-xs text-muted"><slot /></div>
  </div>
</template>
