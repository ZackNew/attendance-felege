<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50 px-4">
    <div class="w-full max-w-sm bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-14 h-14 bg-primary-100 rounded-2xl mb-4">
          <span class="text-2xl">⛪</span>
        </div>
        <h1 class="text-2xl font-bold text-gray-900">CAMS</h1>
        <p class="text-sm text-gray-500 mt-1">Church Attendance Management</p>
      </div>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <div>
          <label for="username" class="label">Username</label>
          <input
            id="username"
            v-model="form.username"
            type="text"
            class="input"
            placeholder="Enter your username"
            autocomplete="username"
            required
          />
        </div>
        <div>
          <label for="password" class="label">Password</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            class="input"
            placeholder="Enter your password"
            autocomplete="current-password"
            required
          />
        </div>
        <div v-if="errorMsg" class="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2">
          {{ errorMsg }}
        </div>
        <button type="submit" class="btn-primary w-full" :disabled="loading">
          <span v-if="loading">Signing in…</span>
          <span v-else>Sign In</span>
        </button>
      </form>

      <p class="text-xs text-gray-400 text-center mt-6">
        Contact your administrator to reset your password.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default' })

const { signIn, roleDashboard } = useAuth()
const form = reactive({ username: '', password: '' })
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  try {
    const data = await signIn(form.username, form.password)
    const meta = data.user?.user_metadata ?? {}
    const dest = meta.must_change_password ? '/change-password' : roleDashboard(meta.role)
    await navigateTo(dest, { replace: true })
  } catch (e: unknown) {
    errorMsg.value = e instanceof Error ? e.message : 'Invalid username or password'
  } finally {
    loading.value = false
  }
}
</script>
