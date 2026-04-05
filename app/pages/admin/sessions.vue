<template>
  <div>
    <SharedPageHeader title="Sessions" />

    <div class="mb-4">
      <label class="label">Filter by Class</label>
      <select v-model="selectedClassId" class="input">
        <option value="">All Classes</option>
        <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <SharedSkeletonList v-if="pending" />
    <SharedEmptyState v-else-if="filteredSessions.length === 0" icon="📅" message="No sessions found." />

    <ul v-else class="space-y-3">
      <li
        v-for="s in filteredSessions" :key="s.id"
        class="card flex items-center justify-between cursor-pointer hover:border-primary-300"
        @click="navigateTo(`/admin/session/${s.id}`)"
      >
        <div>
          <p class="font-medium text-sm text-gray-900">{{ s.className }}</p>
          <p class="text-xs text-gray-500 mt-0.5">{{ formatDateTime(s.start_time) }} · {{ s.duration_hours }}h</p>
          <div class="flex items-center gap-2 mt-1">
            <span v-if="s.is_cancelled" class="badge-red">Cancelled</span>
            <span v-else-if="s.is_locked" class="badge-gray">Locked</span>
            <span v-else class="badge-green">Active</span>
            <span v-if="s.is_recurring" class="badge-purple">Recurring</span>
          </div>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'classadmin' })

const supabase = useSupabaseClient() as any
const pending = ref(true)
const selectedClassId = ref('')

const classes = ref<{ id: string; name: string }[]>([])
const sessions = ref<{ id: string; class_id: string; className: string; start_time: string; duration_hours: number; is_locked: boolean; is_cancelled: boolean; is_recurring: boolean }[]>([])

const filteredSessions = computed(() =>
  selectedClassId.value
    ? sessions.value.filter(s => s.class_id === selectedClassId.value)
    : sessions.value
)

async function loadData(userId: string) {
  const { data: assigned } = await supabase.from('class_admins').select('class_id').eq('user_id', userId)
  const classIds = ((assigned ?? []) as { class_id: string }[]).map(a => a.class_id)
  if (!classIds.length) { pending.value = false; return }

  const [{ data: cls }, { data: sess }] = await Promise.all([
    supabase.from('classes').select('id, name').in('id', classIds).eq('is_active', true).order('name'),
    supabase.from('sessions').select('*').in('class_id', classIds).order('start_time', { ascending: false }),
  ])

  classes.value = (cls ?? []) as { id: string; name: string }[]
  const classMap = Object.fromEntries(classes.value.map(c => [c.id, c.name]))
  sessions.value = ((sess ?? []) as { id: string; class_id: string; start_time: string; duration_hours: number; is_locked: boolean; is_cancelled: boolean; is_recurring: boolean }[]).map(s => ({
    ...s,
    className: classMap[s.class_id] ?? '',
  }))
  pending.value = false
}

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user?.id) loadData(session.user.id)
  else pending.value = false
})

function formatDateTime(dt: string) {
  return new Date(dt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>
