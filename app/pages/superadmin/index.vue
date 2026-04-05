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

    <div class="card">
      <h2 class="text-sm font-semibold text-gray-700 mb-3">Recent Audit Events</h2>
      <div v-if="auditLoading" class="space-y-2">
        <div v-for="i in 5" :key="i" class="h-8 bg-gray-100 rounded animate-pulse" />
      </div>
      <div v-else-if="recentLogs.length === 0">
        <SharedEmptyState message="No audit events yet" icon="📋" />
      </div>
      <ul v-else class="divide-y divide-gray-100 text-sm">
        <li v-for="log in recentLogs" :key="log.id" class="py-2.5 flex items-center justify-between gap-4">
          <div>
            <span class="font-medium text-gray-800">{{ log.action }}</span>
            <span class="text-gray-400 ml-2">{{ log.entity }}</span>
          </div>
          <span class="text-xs text-gray-400 shrink-0">{{ formatDate(log.created_at) }}</span>
        </li>
      </ul>
      <NuxtLink to="/superadmin/audit" class="text-xs text-primary-700 font-medium mt-3 block">
        View all →
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'superadmin' })

const supabase = useSupabaseClient() as any
const { appUser } = useAuth()

const stats = ref({ classes: 0, users: 0, sessions: 0, students: 0 })
const recentLogs = ref<Record<string, unknown>[]>([])
const pending = ref(true)
const auditLoading = ref(true)

onMounted(async () => {
  try {
    const [
      { count: classes },
      { count: students },
      { count: sessions },
      { data: logs },
    ] = await Promise.all([
      supabase.from('classes').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('sessions').select('*', { count: 'exact', head: true }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(5),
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
    recentLogs.value = (logs ?? []) as Record<string, unknown>[]
  } finally {
    pending.value = false
    auditLoading.value = false
  }
})

function formatDate(d: unknown) {
  return new Date(d as string).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>
