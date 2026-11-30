<script setup lang="ts">
const { helpOpen } = useSaciv()
</script>

<template>
  <UModal v-model:open="helpOpen" title="Controls" :ui="{ title: 'font-display text-gold-hi tracking-wider text-lg' }">
    <template #body>
      <div class="text-[13.5px] leading-relaxed text-toned">
        <PanelSection title="Move">
          <ul class="list-disc space-y-1 ps-4.5">
            <li>Drag, or <UKbd value="W" /><UKbd value="A" /><UKbd value="S" /><UKbd value="D" /> / arrow keys to pan</li>
            <li>Scroll, <UKbd value="+" /> <UKbd value="-" /> or pinch to zoom; double-click to zoom in</li>
            <li>Click or drag the minimap to jump</li>
          </ul>
        </PanelSection>
        <PanelSection title="Explore">
          <ul class="list-disc space-y-1 ps-4.5">
            <li>Click a city banner to open the city screen</li>
            <li>Click land to open that province</li>
            <li><UKbd value="/" /> or <UKbd value="meta" /><UKbd value="K" /> to search cities, provinces and landmarks</li>
            <li><UKbd value="L" /> / <UKbd value="shift" /><UKbd value="L" /> next / previous lens · <UKbd value="R" /> resources</li>
            <li>Hover resources (Au, Pt, 🍇 …) and landmarks (✦) for details</li>
            <li><UKbd value="escape" /> closes panels</li>
          </ul>
        </PanelSection>
      </div>
    </template>
  </UModal>
</template>
