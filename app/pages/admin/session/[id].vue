<template>
  <div>
    <SharedPageHeader
      :title="session ? formatDateTime(session.start_time) : 'Session'"
      :subtitle="session ? `${session.duration_hours}h · Grace: ${session.grace_minutes}min` : ''"
      back
    />

    <!-- Stats -->
    <div v-if="session" class="grid grid-cols-3 gap-3 mb-6">
      <div class="card text-center">
        <p class="text-2xl font-bold text-green-600">{{ counts.present }}</p>
        <p class="text-xs text-gray-500 mt-0.5">Present</p>
      </div>
      <div class="card text-center">
        <p class="text-2xl font-bold text-yellow-600">{{ counts.late }}</p>
        <p class="text-xs text-gray-500 mt-0.5">Late</p>
      </div>
      <div class="card text-center">
        <p class="text-2xl font-bold text-red-600">{{ counts.absent }}</p>
        <p class="text-xs text-gray-500 mt-0.5">Absent</p>
      </div>
    </div>

    <!-- Actions -->
    <div v-if="session && !session.is_locked && !session.is_cancelled" class="flex gap-2 mb-4">
      <button class="btn-secondary text-sm" @click="openEdit">Edit Session</button>
      <button class="btn-secondary text-sm text-red-600 border-red-200 hover:bg-red-50" @click="cancelConfirm = true">Cancel Session</button>
    </div>

    <div class="flex justify-between items-center mb-3">
      <h2 class="text-sm font-semibold text-gray-700">Attendance</h2>
      <button class="btn-secondary text-sm" @click="exportExcel">Export Excel</button>
    </div>

    <SharedSkeletonList v-if="pending" />

    <SharedEmptyState v-else-if="attendance.length === 0" icon="📋" message="No attendance records yet." />

    <ul v-else class="space-y-2">
      <li v-for="a in attendance" :key="a.id" class="card flex items-center justify-between">
        <div>
          <p class="font-medium text-sm text-gray-900">{{ a.studentName }}</p>
          <p class="text-xs text-gray-400">ID: {{ a.studentCustomId }}</p>
        </div>
        <div class="flex items-center gap-2">
          <span :class="statusBadge(a.status)">{{ a.status }}</span>
          <span v-if="a.marked_at" class="text-xs text-gray-400">{{ formatTime(a.marked_at) }}</span>
        </div>
      </li>
    </ul>

    <!-- Edit Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showEdit" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showEdit = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 class="text-base font-semibold">Edit Session</h3>
            <div>
              <label class="label">Date & Start Time</label>
              <input v-model="editForm.startTime" type="datetime-local" class="input" />
            </div>
            <div>
              <label class="label">Duration (hours)</label>
              <select v-model="editForm.durationHours" class="input">
                <option value="0.5">30 min</option>
                <option value="1">1 hour</option>
                <option value="1.5">1.5 hours</option>
                <option value="2">2 hours</option>
                <option value="2.5">2.5 hours</option>
                <option value="3">3 hours</option>
              </select>
            </div>
            <div>
              <label class="label">Grace Period (minutes)</label>
              <input v-model.number="editForm.graceMinutes" type="number" class="input" min="0" max="60" />
            </div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showEdit = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveEdit">{{ saving ? 'Saving…' : 'Save' }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <SharedConfirmDialog
      v-model="cancelConfirm"
      title="Cancel Session"
      message="Cancel this session? This cannot be undone."
      confirm-label="Cancel Session"
      danger
      @confirm="cancelSession"
    />
  </div>
</template>

<script setup lang="ts">
import * as XLSX from 'xlsx'

definePageMeta({ layout: 'classadmin' })

const route = useRoute()
const supabase = useSupabaseClient() as any
// const { log } = useAudit()
const { success } = useToast()

const sessionId = route.params.id as string
const session = ref<Record<string, unknown> | null>(null)
const attendance = ref<{ id: string; studentName: string; studentCustomId: string; status: string; marked_at: string | null }[]>([])
const pending = ref(true)
const saving = ref(false)
const showEdit = ref(false)
const cancelConfirm = ref(false)
const editForm = reactive({ startTime: '', durationHours: '1', graceMinutes: 5 })

const counts = computed(() => ({
  present: attendance.value.filter(a => a.status === 'present').length,
  late:    attendance.value.filter(a => a.status === 'late').length,
  absent:  attendance.value.filter(a => a.status === 'absent').length,
}))

async function loadData() {
  const [{ data: s }, { data: att }] = await Promise.all([
    supabase.from('sessions').select('*').eq('id', sessionId).single(),
    supabase.from('attendance').select('id, status, marked_at, students(id, name, student_id)').eq('session_id', sessionId),
  ])
  session.value = s
  attendance.value = (att ?? []).map((a: Record<string, unknown>) => {
    const st = a.students as { name: string; student_id: string } | null
    return {
      id: a.id as string,
      studentName: st?.name ?? '',
      studentCustomId: st?.student_id ?? '',
      status: a.status as string,
      marked_at: a.marked_at as string | null,
    }
  }).sort((a, b) => a.studentName.localeCompare(b.studentName))
  pending.value = false
}

onMounted(loadData)

function openEdit() {
  const s = session.value!
  editForm.startTime = new Date(s.start_time as string).toISOString().slice(0, 16)
  editForm.durationHours = String(s.duration_hours)
  editForm.graceMinutes = s.grace_minutes as number
  showEdit.value = true
}

async function saveEdit() {
  saving.value = true
  try {
    await supabase.from('sessions').update({
      start_time: new Date(editForm.startTime).toISOString(),
      duration_hours: parseFloat(editForm.durationHours),
      grace_minutes: editForm.graceMinutes,
      updated_at: new Date().toISOString(),
    }).eq('id', sessionId)
    // await log('session_edited', 'session', sessionId)
    success('Session updated')
    showEdit.value = false
    await loadData()
  } finally { saving.value = false }
}

async function cancelSession() {
  await supabase.from('sessions').update({ is_cancelled: true }).eq('id', sessionId)
  // await log('session_cancelled', 'session', sessionId)
  success('Session cancelled')
  await loadData()
}

function exportExcel() {
  const rows = attendance.value.map(a => ({
    'Student Name': a.studentName,
    'Student ID': a.studentCustomId,
    'Session Date': formatDateTime(session.value!.start_time as string),
    'Status': a.status,
    'Time Marked': a.marked_at ? formatTime(a.marked_at) : '',
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance')
  XLSX.writeFile(wb, `attendance-${sessionId}.xlsx`)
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

<style scoped>
.dialog-enter-active, .dialog-leave-active { transition: opacity .2s; }
.dialog-enter-from, .dialog-leave-to       { opacity: 0; }
</style>
