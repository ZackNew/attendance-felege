<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40" @click="$emit('update:modelValue', false)" />
        <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
          <h3 class="text-base font-semibold text-gray-900">{{ title }}</h3>
          <p class="text-sm text-gray-600">{{ message }}</p>
          <div class="flex gap-3 justify-end">
            <button class="btn-secondary" @click="$emit('update:modelValue', false)">Cancel</button>
            <button :class="danger ? 'btn-danger' : 'btn-primary'" @click="confirm">{{ confirmLabel }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [boolean]
  'confirm': []
}>()
function confirm() {
  emit('confirm')
  emit('update:modelValue', false)
}
</script>

<style scoped>
.dialog-enter-active, .dialog-leave-active { transition: opacity .2s; }
.dialog-enter-from, .dialog-leave-to       { opacity: 0; }
</style>
