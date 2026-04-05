<template>
  <div>
    <SharedPageHeader title="Sessions" />

    <!-- Tabs -->
    <div class="flex gap-2 mb-4 border-b border-gray-200">
      <button
        v-for="tab in ['upcoming', 'past']" :key="tab"
        class="py-2.5 px-4 text-sm font-medium border-b-2 transition-colors capitalize"
        :class="activeTab === tab
          ? 'border-primary-700 text-primary-700'
          : 'border-transparent text-gray-500 hover:text-gray-700'"
        @click="activeTab = tab"
      >
        {{ tab }}
      </button>
    </div>

    <SharedSkeletonList v-if="pending" />

    <div v-else-if="filteredSessions.length === 0">
      <SharedEmptyState icon="📅" :message="`No ${activeTab} sessions.`" />
    </div>

    <ul v-else class="space-y-3">
      <li
        v-for="s in filteredSessions" :key="s.id"
        class="card"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex-1 min-w-0">
            <p class="font-medium text-gray-900 text-sm">{{ s.className }}</p>
            <p class="text-xs text-gray-500 mt-0.5">{{ formatDateTime(s.start_time) }} · {{ s.duration_hours }}h</p>
            <div class="flex items-center gap-2 mt-1.5">
              <span v-if="s.is_locked" class="badge-gray">Locked</span>
              <span v-else-if="s.is_cancelled" class="badge-red">Cancelled</span>
              <span v-else-if="isWithinWindow(s)" class="badge-green">Open</span>
              <span v-else class="badge-gray">Scheduled</span>
              <span class="text-xs text-gray-400">{{ s.markedCount }}/{{ s.totalStudents }} marked</span>
            </div>
          </div>
          <NuxtLink
            v-if="isWithinWindow(s) && !s.is_locked && !s.is_cancelled"
            :to="`/checker/session/${s.id}`"
            class="btn-primary text-sm shrink-0"
          >
            Open
          </NuxtLink>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'checker' })

const supabase = useSupabaseClient() as any
const pending = ref(true)
const activeTab = ref('upcoming')

interface SessionItem {
  id: string; class_id: string; className: string
  start_time: string; duration_hours: number; grace_minutes: number
  is_locked: boolean; is_cancelled: boolean
  markedCount: number; totalStudents: number
}

const sessions = ref<SessionItem[]>([])
const now = ref(new Date())

onMounted(() => {
  const interval = setInterval(() => { now.value = new Date() }, 60_000)
  onUnmounted(() => clearInterval(interval))
})

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user?.id) loadSessions(session.user.id)
  else pending.value = false
})

async function loadSessions(userId: string) {
  const { data: assigned } = await supabase.from('class_checkers').select('class_id').eq('user_id', userId)
  const classIds = (assigned ?? []).map((a: any) => a.class_id as string)
  if (!classIds.length) { pending.value = false; return }

  const [{ data: cls }, { data: sess }, { data: att }, { data: stu }] = await Promise.all([
    supabase.from('classes').select('id, name').in('id', classIds),
    supabase.from('sessions').select('*').in('class_id', classIds).order('start_time', { ascending: false }),
    supabase.from('attendance').select('session_id, status').in(
      'session_id',
      ((await supabase.from('sessions').select('id').in('class_id', classIds)).data ?? []).map((s: any) => s.id as string)
    ),
    supabase.from('students').select('class_id').in('class_id', classIds).eq('is_active', true),
  ])

  const classMap = Object.fromEntries((cls ?? []).map((c: any) => [c.id, c.name]))
  sessions.value = (sess ?? []).map((s: any) => ({
    ...s,
    className: classMap[s.class_id] ?? '',
    markedCount: (att ?? []).filter((a: any) => a.session_id === s.id).length,
    totalStudents: (stu ?? []).filter((st: any) => st.class_id === s.class_id).length,
  }))
  pending.value = false
}

function isWithinWindow(s: SessionItem) {
  const start = new Date(s.start_time)
  const end = new Date(start.getTime() + s.duration_hours * 3_600_000)
  const windowStart = new Date(start.getTime() - 3_600_000)
  const windowEnd   = new Date(end.getTime()  + 3_600_000)
  return now.value >= windowStart && now.value <= windowEnd
}

const filteredSessions = computed(() => {
  return sessions.value.filter(s => {
    const end = new Date(new Date(s.start_time).getTime() + s.duration_hours * 3_600_000)
    const isPast = end < now.value
    return activeTab.value === 'past' ? isPast : !isPast
  })
})

function formatDateTime(dt: string) {
  return new Date(dt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>
