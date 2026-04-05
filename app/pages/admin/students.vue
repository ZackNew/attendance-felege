<template>
  <div>
    <SharedPageHeader title="Students" />

    <div class="mb-4">
      <label class="label">Filter by Class</label>
      <select v-model="selectedClassId" class="input">
        <option value="">All Classes</option>
        <option v-for="c in classes" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
    </div>

    <SharedSkeletonList v-if="pending" />
    <SharedEmptyState v-else-if="filteredStudents.length === 0" icon="👥" message="No students found." />

    <ul v-else class="space-y-2">
      <li
        v-for="s in filteredStudents" :key="s.id"
        class="card flex items-center justify-between"
      >
        <div>
          <p class="font-medium text-sm text-gray-900">{{ s.name }}</p>
          <p class="text-xs text-gray-400">ID: {{ s.student_id }} · {{ s.className }}</p>
        </div>
        <button class="btn-secondary text-xs py-1.5 px-3" @click="navigateTo(`/admin/class/${s.class_id}`)">
          View Class
        </button>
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
const students = ref<{ id: string; class_id: string; className: string; name: string; student_id: string }[]>([])

const filteredStudents = computed(() =>
  selectedClassId.value
    ? students.value.filter(s => s.class_id === selectedClassId.value)
    : students.value
)

async function loadData(userId: string) {
  const { data: assigned } = await supabase.from('class_admins').select('class_id').eq('user_id', userId)
  const classIds = ((assigned ?? []) as { class_id: string }[]).map(a => a.class_id)
  if (!classIds.length) { pending.value = false; return }

  const [{ data: cls }, { data: stu }] = await Promise.all([
    supabase.from('classes').select('id, name').in('id', classIds).eq('is_active', true).order('name'),
    supabase.from('students').select('id, class_id, name, student_id').in('class_id', classIds).eq('is_active', true).order('name'),
  ])

  classes.value = (cls ?? []) as { id: string; name: string }[]
  const classMap = Object.fromEntries(classes.value.map(c => [c.id, c.name]))
  students.value = ((stu ?? []) as { id: string; class_id: string; name: string; student_id: string }[]).map(s => ({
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
</script>
