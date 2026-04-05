<template>
  <div class="flex flex-col items-center justify-center py-16 text-center">
    <div class="text-5xl mb-4">{{ icon }}</div>
    <p class="text-gray-500 text-sm">{{ message }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ icon?: string; message: string }>()
</script>
