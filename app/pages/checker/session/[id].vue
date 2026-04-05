<template>
  <div>
    <SharedPageHeader
      :title="session ? formatDateTime(session.start_time) : 'Session'"
      :subtitle="session ? session.className : ''"
      back
    />

    <!-- Stats bar -->
    <div v-if="session" class="grid grid-cols-3 gap-3 mb-5">
      <div class="card text-center py-3">
        <p class="text-2xl font-bold text-green-600">{{ counts.present }}</p>
        <p class="text-xs text-gray-500">Present</p>
      </div>
      <div class="card text-center py-3">
        <p class="text-2xl font-bold text-yellow-600">{{ counts.late }}</p>
        <p class="text-xs text-gray-500">Late</p>
      </div>
      <div class="card text-center py-3">
        <p class="text-2xl font-bold text-gray-400">{{ counts.unmarked }}</p>
        <p class="text-xs text-gray-500">Unmarked</p>
      </div>
    </div>

    <!-- Session locked/closed notice -->
    <div v-if="session?.is_locked || session?.is_cancelled" class="bg-gray-100 rounded-xl p-4 text-sm text-center text-gray-600 mb-4">
      {{ session.is_cancelled ? 'This session was cancelled.' : 'This session is locked. No more marking allowed.' }}
    </div>

    <!-- Search & mark -->
    <div v-else>
      <div class="relative mb-4">
        <input
          ref="searchInput"
          v-model="searchQuery"
          class="input pl-10"
          placeholder="Enter Student ID…"
          autocomplete="off"
          @keyup.enter="markFirst"
        />
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/>
        </svg>
      </div>

      <!-- Search results -->
      <div v-if="searchQuery.trim()">
        <div v-if="searchResults.length === 0" class="text-sm text-gray-500 text-center py-4">
          No student found with ID "{{ searchQuery }}"
        </div>
        <ul v-else class="space-y-2 mb-4">
          <li
            v-for="s in searchResults" :key="s.id"
            class="card flex items-center justify-between gap-3"
          >
            <div>
              <p class="font-medium text-sm text-gray-900">{{ s.name }}</p>
              <p class="text-xs text-gray-400">ID: {{ s.student_id }}</p>
            </div>
            <div class="flex items-center gap-2">
              <span v-if="getStatus(s.id)" :class="statusBadge(getStatus(s.id)!)">{{ getStatus(s.id) }}</span>
              <button
                v-if="!getStatus(s.id)"
                class="btn-primary text-sm min-w-[90px]"
                :disabled="marking === s.id"
                @click="markPresent(s)"
              >
                {{ marking === s.id ? '…' : 'Mark Present' }}
              </button>
              <button
                v-else
                class="btn-secondary text-sm"
                :disabled="marking === s.id"
                @click="undoMark(s)"
              >
                Undo
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Marked list -->
    <div class="mt-2">
      <h2 class="text-sm font-semibold text-gray-700 mb-2">Marked Students ({{ markedList.length }})</h2>
      <ul class="space-y-1.5">
        <li
          v-for="a in markedList" :key="a.studentId"
          class="flex items-center justify-between text-sm px-3 py-2.5 bg-white rounded-xl border border-gray-100"
        >
          <div>
            <span class="font-medium text-gray-900">{{ a.studentName }}</span>
            <span class="text-gray-400 ml-2 text-xs">{{ a.studentCustomId }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span :class="statusBadge(a.status)">{{ a.status }}</span>
            <span class="text-xs text-gray-400">{{ formatTime(a.marked_at) }}</span>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'checker' })

const route = useRoute()
const supabase = useSupabaseClient() as any
const { appUser } = useAuth()
const { log } = useAudit()
const { error: toastError } = useToast()

const sessionId = route.params.id as string
const session = ref<Record<string, unknown> & { className?: string } | null>(null)
const students = ref<{ id: string; name: string; student_id: string }[]>([])
const attendanceMap = ref<Map<string, { status: string; marked_at: string; id: string }>>(new Map())

const searchQuery = ref('')
const marking = ref<string | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)

const now = ref(new Date())
onMounted(() => {
  const iv = setInterval(() => { now.value = new Date() }, 10_000)
  onUnmounted(() => clearInterval(iv))
  loadData()
  nextTick(() => searchInput.value?.focus())
})

async function loadData() {
  const { data: s } = await supabase.from('sessions').select('*, classes(name)').eq('id', sessionId).single()
  if (s) {
    session.value = { ...s, className: (s.classes as { name: string } | null)?.name ?? '' }
  }

  const { data: stu } = await supabase.from('students').select('id, name, student_id').eq('class_id', session.value?.class_id as string).eq('is_active', true)
  students.value = stu ?? []

  const { data: att } = await supabase.from('attendance').select('*').eq('session_id', sessionId)
  attendanceMap.value = new Map((att ?? []).map(a => [a.student_id, { status: a.status, marked_at: a.marked_at, id: a.id }]))
}

const searchResults = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return []
  return students.value.filter(s => s.student_id.toLowerCase().includes(q))
})

const markedList = computed(() => {
  return students.value
    .filter(s => attendanceMap.value.has(s.id))
    .map(s => {
      const a = attendanceMap.value.get(s.id)!
      return { studentId: s.id, studentName: s.name, studentCustomId: s.student_id, status: a.status, marked_at: a.marked_at }
    })
    .sort((a, b) => new Date(b.marked_at).getTime() - new Date(a.marked_at).getTime())
})

const counts = computed(() => ({
  present: markedList.value.filter(a => a.status === 'present').length,
  late:    markedList.value.filter(a => a.status === 'late').length,
  unmarked: students.value.length - markedList.value.length,
}))

function getStatus(studentId: string) {
  return attendanceMap.value.get(studentId)?.status ?? null
}

function isLate() {
  if (!session.value) return false
  const start = new Date(session.value.start_time as string)
  const graceEnd = new Date(start.getTime() + (session.value.grace_minutes as number) * 60_000)
  return now.value > graceEnd
}

async function markPresent(student: typeof students.value[0]) {
  marking.value = student.id
  const status = isLate() ? 'late' : 'present'
  try {
    const { error } = await supabase.from('attendance').upsert({
      session_id: sessionId,
      student_id: student.id,
      status,
      marked_at: new Date().toISOString(),
      marked_by: appUser.value!.id,
    }, { onConflict: 'session_id,student_id' })
    if (error) throw error

    attendanceMap.value.set(student.id, { status, marked_at: new Date().toISOString(), id: '' })
    await log('attendance_marked', 'attendance', `${sessionId}:${student.id}`, { status, student_id: student.student_id })
    searchQuery.value = ''
    nextTick(() => searchInput.value?.focus())
  } catch (e: unknown) {
    toastError(e instanceof Error ? e.message : 'Failed to mark')
  } finally { marking.value = null }
}

async function undoMark(student: typeof students.value[0]) {
  marking.value = student.id
  try {
    const old = attendanceMap.value.get(student.id)
    await supabase.from('attendance').delete().eq('session_id', sessionId).eq('student_id', student.id)
    attendanceMap.value.delete(student.id)
    await log('attendance_corrected', 'attendance', `${sessionId}:${student.id}`, { old_status: old?.status, new_status: 'unmarked' })
  } finally { marking.value = null }
}

function markFirst() {
  if (searchResults.value.length === 1 && !getStatus(searchResults.value[0].id)) {
    markPresent(searchResults.value[0])
  }
}

function statusBadge(s: string) {
  return s === 'present' ? 'badge-green' : s === 'late' ? 'badge-yellow' : 'badge-red'
}
function formatDateTime(dt: unknown) {
  return new Date(dt as string).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function formatTime(dt: string) {
  return new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}
</script>
