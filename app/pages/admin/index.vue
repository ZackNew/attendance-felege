<template>
  <div>
    <SharedPageHeader title="My Classes" :subtitle="`Welcome, ${appUser?.username}`" />

    <SharedSkeletonList v-if="pending" />

    <div v-else-if="classes.length === 0">
      <SharedEmptyState icon="📚" message="No classes assigned to you yet." />
    </div>

    <ul v-else class="space-y-3">
      <li
        v-for="cls in classes" :key="cls.id"
        class="card flex items-center justify-between cursor-pointer hover:border-primary-300 transition-colors"
        @click="navigateTo(`/admin/class/${cls.id}`)"
      >
        <div>
          <p class="font-medium text-gray-900">{{ cls.name }}</p>
          <p class="text-xs text-gray-400 mt-0.5">{{ cls.studentCount }} students · {{ cls.sessionCount }} sessions</p>
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'classadmin' })

const supabase = useSupabaseClient() as any
const { appUser } = useAuth()
const pending = ref(true)
const classes = ref<{ id: string; name: string; studentCount: number; sessionCount: number }[]>([])

async function loadData(userId: string) {
  const { data: assigned } = await supabase
    .from('class_admins')
    .select('class_id')
    .eq('user_id', userId)

  const classIds = ((assigned ?? []) as { class_id: string }[]).map(a => a.class_id)
  if (!classIds.length) { pending.value = false; return }

  const [{ data: cls }, { data: students }, { data: sessions }] = await Promise.all([
    supabase.from('classes').select('id, name').in('id', classIds).eq('is_active', true).order('name'),
    supabase.from('students').select('id, class_id').in('class_id', classIds).eq('is_active', true),
    supabase.from('sessions').select('id, class_id').in('class_id', classIds),
  ])

  classes.value = ((cls ?? []) as { id: string; name: string }[]).map(c => ({
    ...c,
    studentCount: ((students ?? []) as { class_id: string }[]).filter(s => s.class_id === c.id).length,
    sessionCount: ((sessions ?? []) as { class_id: string }[]).filter(s => s.class_id === c.id).length,
  }))
  pending.value = false
}

onMounted(async () => {
  const { data: { session } } = await supabase.auth.getSession()
  if (session?.user?.id) loadData(session.user.id)
  else pending.value = false
})
</script>
