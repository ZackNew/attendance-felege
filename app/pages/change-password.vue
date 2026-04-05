<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-700 to-primary-900 px-4">
    <div class="w-full max-w-sm bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-14 h-14 bg-yellow-100 rounded-2xl mb-4">
          <span class="text-2xl">🔑</span>
        </div>
        <h1 class="text-xl font-bold text-gray-900">Set New Password</h1>
        <p class="text-sm text-gray-500 mt-1">You must change your password before continuing.</p>
      </div>

      <form class="space-y-4" @submit.prevent="handleChange">
        <div>
          <label class="label">New Password</label>
          <input
            v-model="form.password"
            type="password"
            class="input"
            placeholder="At least 8 characters"
            minlength="8"
            required
          />
        </div>
        <div>
          <label class="label">Confirm Password</label>
          <input
            v-model="form.confirm"
            type="password"
            class="input"
            placeholder="Repeat password"
            required
          />
        </div>
        <div v-if="errorMsg" class="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2">
          {{ errorMsg }}
        </div>
        <button type="submit" class="btn-primary w-full" :disabled="loading">
          <span v-if="loading">Saving…</span>
          <span v-else>Set Password & Continue</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default' })

const { changePassword, roleDashboard, appUser } = useAuth()
const { log } = useAudit()
const form = reactive({ password: '', confirm: '' })
const loading = ref(false)
const errorMsg = ref('')

async function handleChange() {
  errorMsg.value = ''
  if (form.password !== form.confirm) {
    errorMsg.value = 'Passwords do not match'
    return
  }
  // Capture role BEFORE the password change mutates the session
  const dest = roleDashboard()
  loading.value = true
  try {
    await changePassword(form.password)
    await log('forced_password_changed', 'user', appUser.value?.id)
    await navigateTo(dest, { replace: true })
  } catch (e: unknown) {
    errorMsg.value = e instanceof Error ? e.message : 'Failed to update password'
  } finally {
    loading.value = false
  }
}
</script>
