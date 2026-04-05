<template>
  <div>
    <SharedPageHeader title="Reports" />

    <div class="mb-4">
      <label class="label">Select Class</label>
      <select v-model="selectedClassId" class="input">
        <option value="">Choose a class…</option>
        <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <div v-if="loading" class="space-y-4">
      <div v-for="i in 3" :key="i" class="h-40 bg-gray-100 rounded-xl animate-pulse" />
    </div>

    <div v-else-if="selectedClassId && !loading">
      <!-- Summary stats -->
      <div class="grid grid-cols-3 gap-3 mb-6">
        <div class="card text-center">
          <p class="text-2xl font-bold text-primary-700">{{ summary.totalSessions }}</p>
          <p class="text-xs text-gray-500 mt-0.5">Sessions</p>
        </div>
        <div class="card text-center">
          <p class="text-2xl font-bold text-green-600">{{ summary.avgAttendance }}%</p>
          <p class="text-xs text-gray-500 mt-0.5">Avg Attendance</p>
        </div>
        <div class="card text-center">
          <p class="text-2xl font-bold text-gray-700">{{ summary.totalStudents }}</p>
          <p class="text-xs text-gray-500 mt-0.5">Students</p>
        </div>
      </div>

      <!-- Attendance trend chart -->
      <div class="card mb-6">
        <h2 class="text-sm font-semibold text-gray-700 mb-3">Attendance Rate Over Time</h2>
        <Line v-if="chartData.labels.length" :data="chartData" :options="chartOptions" />
        <SharedEmptyState v-else message="Not enough data for chart." icon="📈" />
      </div>

      <!-- Per-student table -->
      <div class="card mb-6">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-semibold text-gray-700">Per-Student Attendance</h2>
          <button class="btn-secondary text-xs" @click="exportStudentReport">Export Excel</button>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs text-gray-500 border-b border-gray-100">
                <th class="pb-2">Student</th>
                <th class="pb-2">ID</th>
                <th class="pb-2">Present</th>
                <th class="pb-2">Late</th>
                <th class="pb-2">Absent</th>
                <th class="pb-2">Rate</th>
                <th class="pb-2">Streak</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="row in studentStats" :key="row.id" class="py-2">
                <td class="py-2 font-medium text-gray-900">{{ row.name }}</td>
                <td class="py-2 text-gray-500">{{ row.studentId }}</td>
                <td class="py-2 text-green-600">{{ row.present }}</td>
                <td class="py-2 text-yellow-600">{{ row.late }}</td>
                <td class="py-2 text-red-600">{{ row.absent }}</td>
                <td class="py-2">
                  <span :class="row.rate >= 80 ? 'badge-green' : row.rate >= 60 ? 'badge-yellow' : 'badge-red'">
                    {{ row.rate }}%
                  </span>
                </td>
                <td class="py-2">
                  <span v-if="row.absentStreak >= 3" class="badge-red">{{ row.absentStreak }}x absent</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <SharedEmptyState v-else-if="!selectedClassId" icon="📊" message="Select a class to view reports." />
  </div>
</template>

<script setup lang="ts">
import * as XLSX from 'xlsx'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Title, Tooltip, Legend, Filler,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

definePageMeta({ layout: 'classadmin' })

const supabase = useSupabaseClient() as any
const classes = ref<{ id: string; name: string }[]>([])
const selectedClassId = ref('')
const loading = ref(false)

const sessions = ref<{ id: string; start_time: string }[]>([])
const allAttendance = ref<{ session_id: string; student_id: string; status: string }[]>([])
const studentsList = ref<{ id: string; name: string; student_id: string }[]>([])

async function loadClasses(userId: string) {
  const { data: assigned } = await supabase.from('class_admins').select('class_id').eq('user_id', userId)
  const ids = ((assigned ?? []) as { class_id: string }[]).map(a => a.class_id)
  if (ids.length) {
    const { data } = await supabase.from('classes').select('id, name').in('id', ids).eq('is_active', true).order('name')
    classes.value = (data ?? []) as { id: string; name: string }[]
  }
}

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user?.id) loadClasses(session.user.id)
})

watch(selectedClassId, async (cid) => {
  if (!cid) return
  loading.value = true
  const [{ data: s }, { data: att }, { data: stu }] = await Promise.all([
    supabase.from('sessions').select('id, start_time').eq('class_id', cid).eq('is_cancelled', false).order('start_time'),
    supabase.from('attendance').select('session_id, student_id, status').in(
      'session_id',
      ((await supabase.from('sessions').select('id').eq('class_id', cid).eq('is_cancelled', false)).data ?? []).map((s: { id: string }) => s.id)
    ),
    supabase.from('students').select('id, name, student_id').eq('class_id', cid).eq('is_active', true).order('name'),
  ])
  sessions.value = s ?? []
  allAttendance.value = att ?? []
  studentsList.value = stu ?? []
  loading.value = false
})

const summary = computed(() => {
  const total = sessions.value.length
  if (!total) return { totalSessions: 0, avgAttendance: 0, totalStudents: studentsList.value.length }
  const presentCount = allAttendance.value.filter(a => a.status === 'present' || a.status === 'late').length
  const totalExpected = total * studentsList.value.length
  const avg = totalExpected > 0 ? Math.round((presentCount / totalExpected) * 100) : 0
  return { totalSessions: total, avgAttendance: avg, totalStudents: studentsList.value.length }
})

const chartData = computed(() => {
  const labels = sessions.value.slice(-12).map(s =>
    new Date(s.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  )
  const data = sessions.value.slice(-12).map(s => {
    const att = allAttendance.value.filter(a => a.session_id === s.id)
    const present = att.filter(a => a.status !== 'absent').length
    const total = studentsList.value.length
    return total > 0 ? Math.round((present / total) * 100) : 0
  })
  return {
    labels,
    datasets: [{
      label: 'Attendance %',
      data,
      borderColor: '#7c3aed',
      backgroundColor: 'rgba(124,58,237,0.08)',
      tension: 0.3,
      fill: true,
    }],
  }
})

const chartOptions = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: { y: { min: 0, max: 100, ticks: { callback: (v: string | number) => `${v}%` } } },
}

const studentStats = computed(() => studentsList.value.map(s => {
  const att = allAttendance.value.filter(a => a.student_id === s.id)
  const present = att.filter(a => a.status === 'present').length
  const late = att.filter(a => a.status === 'late').length
  const absent = att.filter(a => a.status === 'absent').length
  const total = att.length
  const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0

  // Absent streak: count consecutive absents from most recent sessions
  const sessionOrder = sessions.value.map(ss => ss.id)
  let streak = 0
  for (let i = sessionOrder.length - 1; i >= 0; i--) {
    const a = att.find(a => a.session_id === sessionOrder[i])
    if (a?.status === 'absent') streak++; else break
  }

  return { id: s.id, name: s.name, studentId: s.student_id, present, late, absent, rate, absentStreak: streak }
}))

function exportStudentReport() {
  const rows = studentStats.value.map(r => ({
    'Student Name': r.name,
    'Student ID': r.studentId,
    'Present': r.present,
    'Late': r.late,
    'Absent': r.absent,
    'Attendance Rate': `${r.rate}%`,
    'Absent Streak': r.absentStreak,
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Student Report')
  XLSX.writeFile(wb, `report-${selectedClassId.value}.xlsx`)
}
</script>
