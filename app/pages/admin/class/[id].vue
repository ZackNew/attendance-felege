<template>
  <div>
    <SharedPageHeader :title="cls?.name ?? 'Class'" :subtitle="`${students.length} students`" back />

    <div class="flex gap-2 mb-6 border-b border-gray-200">
      <button
        v-for="tab in tabs" :key="tab.id"
        class="py-2.5 px-4 text-sm font-medium border-b-2 transition-colors"
        :class="activeTab === tab.id
          ? 'border-primary-700 text-primary-700'
          : 'border-transparent text-gray-500 hover:text-gray-700'"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Students Tab -->
    <div v-if="activeTab === 'students'">
      <div class="flex justify-end mb-3">
        <button class="btn-primary text-sm" @click="openAddStudent">+ Add Student</button>
      </div>
      <SharedSkeletonList v-if="loadingStudents" />
      <SharedEmptyState v-else-if="students.length === 0" icon="👥" message="No students yet." />
      <ul v-else class="space-y-2">
        <li v-for="s in students" :key="s.id" class="card flex items-center justify-between">
          <div>
            <p class="font-medium text-sm text-gray-900">{{ s.name }}</p>
            <p class="text-xs text-gray-400">ID: {{ s.student_id }}</p>
          </div>
          <div class="flex gap-2">
            <button class="btn-secondary text-xs py-1 px-2.5" @click="openEditStudent(s)">Edit</button>
            <button class="btn-secondary text-xs py-1 px-2.5 text-red-600 border-red-200 hover:bg-red-50" @click="removeStudent(s)">Remove</button>
          </div>
        </li>
      </ul>
    </div>

    <!-- Sessions Tab -->
    <div v-if="activeTab === 'sessions'">
      <div class="flex justify-end mb-3">
        <button class="btn-primary text-sm" @click="openCreateSession">+ New Session</button>
      </div>
      <SharedSkeletonList v-if="loadingSessions" />
      <SharedEmptyState v-else-if="sessions.length === 0" icon="📅" message="No sessions yet." />
      <ul v-else class="space-y-2">
        <li
          v-for="s in sessions" :key="s.id"
          class="card flex items-center justify-between cursor-pointer hover:border-primary-300"
          @click="navigateTo(`/admin/session/${s.id}`)"
        >
          <div>
            <p class="font-medium text-sm text-gray-900">{{ formatDateTime(s.start_time) }}</p>
            <div class="flex items-center gap-2 mt-1">
              <span v-if="s.is_cancelled" class="badge-red">Cancelled</span>
              <span v-else-if="s.is_locked" class="badge-gray">Locked</span>
              <span v-else class="badge-green">Active</span>
              <span v-if="s.is_recurring" class="badge-purple">Recurring</span>
              <span class="text-xs text-gray-400">{{ s.duration_hours }}h · {{ s.grace_minutes }}min grace</span>
            </div>
          </div>
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </li>
      </ul>
    </div>

    <!-- Student Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showStudentModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showStudentModal = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 class="text-base font-semibold">{{ editStudent ? 'Edit Student' : 'Add Student' }}</h3>
            <div>
              <label class="label">Name</label>
              <input v-model="studentForm.name" class="input" placeholder="Full name" required />
            </div>
            <div>
              <label class="label">Student ID</label>
              <input v-model="studentForm.studentId" class="input" placeholder="e.g. S001" :disabled="!!editStudent" />
            </div>
            <div v-if="studentError" class="text-sm text-red-600">{{ studentError }}</div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showStudentModal = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveStudent">{{ saving ? 'Saving…' : 'Save' }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Session Form Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showSessionModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div class="absolute inset-0 bg-black/40" @click="showSessionModal = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4 my-8">
            <h3 class="text-base font-semibold">New Session</h3>
            <div>
              <label class="label">Date & Start Time</label>
              <input v-model="sessionForm.startTime" type="datetime-local" class="input" required />
            </div>
            <div>
              <label class="label">Duration (hours)</label>
              <select v-model="sessionForm.durationHours" class="input">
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
              <input v-model.number="sessionForm.graceMinutes" type="number" class="input" min="0" max="60" />
            </div>
            <div>
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="sessionForm.isRecurring" type="checkbox" class="rounded" />
                <span class="text-sm font-medium">Recurring (weekly)</span>
              </label>
            </div>
            <div v-if="sessionError" class="text-sm text-red-600">{{ sessionError }}</div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showSessionModal = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveSession">{{ saving ? 'Saving…' : 'Create' }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'classadmin' })

const route = useRoute()
const supabase = useSupabaseClient() as any
const { appUser } = useAuth()
// const { log } = useAudit()
const { success, error: toastError } = useToast()

const classId = route.params.id as string
const cls = ref<{ id: string; name: string } | null>(null)
const students = ref<{ id: string; name: string; student_id: string }[]>([])
const sessions = ref<{ id: string; start_time: string; duration_hours: number; grace_minutes: number; is_recurring: boolean; is_cancelled: boolean; is_locked: boolean }[]>([])

const activeTab = ref('students')
const tabs = [{ id: 'students', label: 'Students' }, { id: 'sessions', label: 'Sessions' }]

const loadingStudents = ref(true)
const loadingSessions = ref(true)
const saving = ref(false)

// Student modal
const showStudentModal = ref(false)
const editStudent = ref<{ id: string; name: string; student_id: string } | null>(null)
const studentForm = reactive({ name: '', studentId: '' })
const studentError = ref('')

// Session modal
const showSessionModal = ref(false)
const sessionForm = reactive({ startTime: '', durationHours: '1', graceMinutes: 5, isRecurring: false })
const sessionError = ref('')

async function loadClass() {
  const { data } = await supabase.from('classes').select('id, name').eq('id', classId).single()
  cls.value = data
}
async function loadStudents() {
  const { data } = await supabase.from('students').select('id, name, student_id').eq('class_id', classId).eq('is_active', true).order('name')
  students.value = data ?? []
  loadingStudents.value = false
}
async function loadSessions() {
  const { data } = await supabase.from('sessions').select('*').eq('class_id', classId).order('start_time', { ascending: false })
  sessions.value = data ?? []
  loadingSessions.value = false
}

onMounted(() => { loadClass(); loadStudents(); loadSessions() })

function openAddStudent() { editStudent.value = null; studentForm.name = ''; studentForm.studentId = ''; studentError.value = ''; showStudentModal.value = true }
function openEditStudent(s: typeof students.value[0]) { editStudent.value = s; studentForm.name = s.name; studentForm.studentId = s.student_id; studentError.value = ''; showStudentModal.value = true }

async function saveStudent() {
  studentError.value = ''
  if (!studentForm.name.trim() || !studentForm.studentId.trim()) { studentError.value = 'All fields required'; return }
  saving.value = true
  try {
    if (editStudent.value) {
      await supabase.from('students').update({ name: studentForm.name, updated_at: new Date().toISOString() }).eq('id', editStudent.value.id)
      // await log('student_edited', 'student', editStudent.value.id, { name: studentForm.name })
    } else {
      const { data, error } = await supabase.from('students').insert({ class_id: classId, name: studentForm.name, student_id: studentForm.studentId }).select().single()
      if (error) { studentError.value = error.message.includes('unique') ? 'Student ID already exists in this class' : error.message; return }
      // await log('student_added', 'student', data?.id, { name: studentForm.name, student_id: studentForm.studentId, class_id: classId })
    }
    success(editStudent.value ? 'Student updated' : 'Student added')
    showStudentModal.value = false
    await loadStudents()
  } finally { saving.value = false }
}

async function removeStudent(s: typeof students.value[0]) {
  if (!confirm(`Remove ${s.name}? Their attendance history will be preserved.`)) return
  await supabase.from('students').update({ is_active: false }).eq('id', s.id)
  // await log('student_removed', 'student', s.id, { class_id: classId })
  success('Student removed')
  await loadStudents()
}

function openCreateSession() { sessionForm.startTime = ''; sessionForm.durationHours = '1'; sessionForm.graceMinutes = 5; sessionForm.isRecurring = false; sessionError.value = ''; showSessionModal.value = true }

async function saveSession() {
  if (!sessionForm.startTime) { sessionError.value = 'Start time is required'; return }
  saving.value = true
  try {
    const { data, error } = await supabase.from('sessions').insert({
      class_id: classId,
      start_time: new Date(sessionForm.startTime).toISOString(),
      duration_hours: parseFloat(sessionForm.durationHours),
      grace_minutes: sessionForm.graceMinutes,
      is_recurring: sessionForm.isRecurring,
      created_by: appUser.value!.id,
    }).select().single()
    if (error) throw error

    if (sessionForm.isRecurring) {
      // Pre-create 12 weeks of recurring sessions
      const rows = []
      for (let w = 1; w <= 12; w++) {
        const st = new Date(sessionForm.startTime)
        st.setDate(st.getDate() + w * 7)
        rows.push({
          class_id: classId,
          start_time: st.toISOString(),
          duration_hours: parseFloat(sessionForm.durationHours),
          grace_minutes: sessionForm.graceMinutes,
          is_recurring: true,
          recurring_parent_id: data?.id,
          created_by: appUser.value!.id,
        })
      }
      await supabase.from('sessions').insert(rows)
    }

    // await log('session_created', 'session', data?.id, { class_id: classId, start_time: sessionForm.startTime, recurring: sessionForm.isRecurring })
    success('Session created')
    showSessionModal.value = false
    await loadSessions()
  } catch (e: unknown) {
    sessionError.value = e instanceof Error ? e.message : 'Failed to create session'
  } finally { saving.value = false }
}

function formatDateTime(dt: string) {
  return new Date(dt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.dialog-enter-active, .dialog-leave-active { transition: opacity .2s; }
.dialog-enter-from, .dialog-leave-to       { opacity: 0; }
</style>
