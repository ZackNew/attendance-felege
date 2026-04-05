<template>
  <div>
    <SharedPageHeader title="Audit Log" />

    <!-- Filters -->
    <div class="flex flex-wrap gap-2 mb-4">
      <input v-model="filters.actor" class="input w-auto text-sm" placeholder="Actor username…" />
      <select v-model="filters.entity" class="input w-auto text-sm">
        <option value="">All Entities</option>
        <option>class</option><option>user</option><option>student</option>
        <option>session</option><option>attendance</option>
      </select>
      <input v-model="filters.from" type="date" class="input w-auto text-sm" />
      <input v-model="filters.to" type="date" class="input w-auto text-sm" />
      <button class="btn-secondary text-sm" @click="loadLogs">Apply</button>
    </div>

    <SharedSkeletonList v-if="pending" />

    <div v-else-if="logs.length === 0">
      <SharedEmptyState icon="📋" message="No audit events found." />
    </div>

    <div v-else class="space-y-2">
      <div
        v-for="entry in logs" :key="entry.id"
        class="card text-sm"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <span class="font-medium text-gray-900">{{ entry.action }}</span>
            <span class="text-gray-400 ml-1.5">on {{ entry.entity }}</span>
            <span v-if="entry.entity_id" class="text-gray-400 ml-1 text-xs font-mono truncate max-w-[120px] inline-block align-bottom">{{ entry.entity_id }}</span>
          </div>
          <span class="text-xs text-gray-400 shrink-0">{{ formatDate(entry.created_at) }}</span>
        </div>
        <div v-if="entry.metadata" class="mt-1 text-xs text-gray-500 font-mono bg-gray-50 rounded p-1.5 overflow-x-auto">
          {{ JSON.stringify(entry.metadata, null, 2) }}
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="logs.length > 0" class="flex justify-between items-center mt-4">
      <button class="btn-secondary text-sm" :disabled="page === 0" @click="page--; loadLogs()">← Prev</button>
      <span class="text-sm text-gray-500">Page {{ page + 1 }}</span>
      <button class="btn-secondary text-sm" :disabled="logs.length < pageSize" @click="page++; loadLogs()">Next →</button>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'superadmin' })

const supabase = useSupabaseClient() as any
const pending = ref(true)
const logs = ref<Record<string, unknown>[]>([])
const page = ref(0)
const pageSize = 25

const filters = reactive({ actor: '', entity: '', from: '', to: '' })

async function loadLogs() {
  pending.value = true
  let q = supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .range(page.value * pageSize, (page.value + 1) * pageSize - 1)

  if (filters.entity) q = q.eq('entity', filters.entity)
  if (filters.from)   q = q.gte('created_at', filters.from)
  if (filters.to)     q = q.lte('created_at', filters.to + 'T23:59:59')

  const { data } = await q
  logs.value = data ?? []
  pending.value = false
}

onMounted(loadLogs)

function formatDate(d: unknown) {
  return new Date(d as string).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>
