<template>
  <div>
    <SharedPageHeader title="Dashboard" :subtitle="`Welcome, ${appUser?.username}`" />

    <div v-if="pending" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div v-for="i in 4" :key="i" class="h-24 bg-gray-100 rounded-xl animate-pulse" />
    </div>

    <div v-else class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <div class="card text-center">
        <p class="text-3xl font-bold text-primary-700">{{ stats.classes }}</p>
        <p class="text-sm text-gray-500 mt-1">Classes</p>
      </div>
      <div class="card text-center">
        <p class="text-3xl font-bold text-primary-700">{{ stats.users }}</p>
        <p class="text-sm text-gray-500 mt-1">Users</p>
      </div>
      <div class="card text-center">
        <p class="text-3xl font-bold text-primary-700">{{ stats.sessions }}</p>
        <p class="text-sm text-gray-500 mt-1">Sessions</p>
      </div>
      <div class="card text-center">
        <p class="text-3xl font-bold text-primary-700">{{ stats.students }}</p>
        <p class="text-sm text-gray-500 mt-1">Students</p>
      </div>
    </div>

    <!-- Audit log section removed -->
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'superadmin' })

const supabase = useSupabaseClient() as any
const { appUser } = useAuth()

const stats = ref({ classes: 0, users: 0, sessions: 0, students: 0 })
const pending = ref(true)

onMounted(async () => {
  try {
    const [
      { count: classes },
      { count: students },
      { count: sessions },
    ] = await Promise.all([
      supabase.from('classes').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('sessions').select('*', { count: 'exact', head: true }),
    ])

    let userCount = 0
    try {
      const usersData = await $fetch('/api/admin/users/list') as { users: unknown[] }
      userCount = usersData.users.length
    } catch { /* service key not set or API error — show 0 */ }

    stats.value = {
      classes: classes ?? 0,
      students: students ?? 0,
      sessions: sessions ?? 0,
      users: userCount,
    }
  } finally {
    pending.value = false
  }
})
</script>
