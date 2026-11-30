<script setup lang="ts">
defineProps<{ color: string; label: string }>()
</script>

<template>
  <div
    class="grid h-17.5 w-15.5 flex-none place-items-center text-[15px] font-bold tabular-nums text-[#0c1220] [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
    :style="{ background: color }"
  >
    {{ label }}
  </div>
</template>
