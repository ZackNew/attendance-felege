<template>
  <div class="space-y-3">
    <div v-for="i in count" :key="i" class="h-16 bg-gray-100 rounded-xl animate-pulse" />
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 4 })
</script>
