<template>
  <div>
    <SharedPageHeader title="Classes">
      <button class="btn-primary" @click="openCreate">+ New Class</button>
    </SharedPageHeader>

    <SharedSkeletonList v-if="pending" />

    <div v-else-if="classes.length === 0">
      <SharedEmptyState icon="📚" message="No classes yet. Create your first class." />
    </div>

    <ul v-else class="space-y-3">
      <li
        v-for="cls in classes" :key="cls.id"
        class="card flex items-center justify-between gap-4"
      >
        <div>
          <p class="font-medium text-gray-900">{{ cls.name }}</p>
          <div class="flex items-center gap-2 mt-1">
            <span :class="cls.is_active ? 'badge-green' : 'badge-gray'">
              {{ cls.is_active ? 'Active' : 'Inactive' }}
            </span>
            <span class="text-xs text-gray-400">{{ cls.adminCount }} admin(s) · {{ cls.checkerCount }} checker(s)</span>
          </div>
        </div>
        <div class="flex gap-2">
          <button class="btn-secondary text-xs py-1.5 px-3" @click="openEdit(cls)">Edit</button>
          <button class="btn-secondary text-xs py-1.5 px-3" @click="openAssign(cls)">Assign</button>
          <button
            class="btn-secondary text-xs py-1.5 px-3 text-red-600 border-red-200 hover:bg-red-50"
            @click="toggleActive(cls)"
          >
            {{ cls.is_active ? 'Deactivate' : 'Activate' }}
          </button>
        </div>
      </li>
    </ul>

    <!-- Create/Edit Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showModal = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 class="text-base font-semibold">{{ editing ? 'Edit Class' : 'New Class' }}</h3>
            <div>
              <label class="label">Class Name</label>
              <input v-model="form.name" class="input" placeholder="e.g. Grade 8A" required />
            </div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showModal = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveClass">
                {{ saving ? 'Saving…' : 'Save' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Assign Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showAssign" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showAssign = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 class="text-base font-semibold">Assign Users — {{ assignTarget?.name }}</h3>
            <div v-for="roleGroup in ['class_admin', 'checker'] as const" :key="roleGroup">
              <p class="text-sm font-medium text-gray-700 mb-2 capitalize">{{ roleGroup === 'class_admin' ? 'Class Admins' : 'Checkers' }}</p>
              <div v-if="usersByRole(roleGroup).length === 0" class="text-xs text-gray-400 mb-2">No users with this role.</div>
              <label
                v-for="u in usersByRole(roleGroup)" :key="u.id"
                class="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  class="rounded"
                  :checked="isAssigned(roleGroup, u.id)"
                  @change="toggleAssign(roleGroup, u.id)"
                />
                <span class="text-sm text-gray-800">{{ u.username }}</span>
              </label>
            </div>
            <div class="flex justify-end gap-3">
              <button class="btn-secondary" @click="showAssign = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveAssignments">
                {{ saving ? 'Saving…' : 'Save Assignments' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'superadmin' })

interface ClassRow {
  id: string; name: string; is_active: boolean
  adminCount: number; checkerCount: number
}
interface UserRow { id: string; username: string; role: string; isActive?: boolean }

const supabase = useSupabaseClient() as any
// const { log } = useAudit()
const { success, error: toastError } = useToast()

const classes = ref<ClassRow[]>([])
const allUsers = ref<UserRow[]>([])
const pending = ref(true)
const saving = ref(false)

const showModal = ref(false)
const editing = ref<ClassRow | null>(null)
const form = reactive({ name: '' })

const showAssign = ref(false)
const assignTarget = ref<ClassRow | null>(null)
const assignedAdmins = ref<Set<string>>(new Set())
const assignedCheckers = ref<Set<string>>(new Set())

async function loadClasses() {
  const [{ data: cls }, { data: admins }, { data: checkers }] = await Promise.all([
    supabase.from('classes').select('id, name, is_active').order('name'),
    supabase.from('class_admins').select('class_id, user_id'),
    supabase.from('class_checkers').select('class_id, user_id'),
  ])
  classes.value = (cls ?? []).map(c => ({
    ...c,
    adminCount: (admins ?? []).filter(a => a.class_id === c.id).length,
    checkerCount: (checkers ?? []).filter(a => a.class_id === c.id).length,
  }))
  pending.value = false
}

async function loadUsers() {
  const data = await $fetch('/api/admin/users/list') as { users: UserRow[] }
  allUsers.value = data.users.filter(u => u.isActive !== false)
}

onMounted(() => { loadClasses(); loadUsers() })

function openCreate() { editing.value = null; form.name = ''; showModal.value = true }
function openEdit(cls: ClassRow) { editing.value = cls; form.name = cls.name; showModal.value = true }

async function saveClass() {
  if (!form.name.trim()) return
  saving.value = true
  try {
    if (editing.value) {
      await supabase.from('classes').update({ name: form.name, updated_at: new Date().toISOString() }).eq('id', editing.value.id)
      // await log('class_edited', 'class', editing.value.id, { name: form.name })
      success('Class updated')
    } else {
      const { data } = await supabase.from('classes').insert({ name: form.name }).select().single()
      // await log('class_created', 'class', data?.id, { name: form.name })
      success('Class created')
    }
    showModal.value = false
    await loadClasses()
  } catch { toastError('Failed to save class') }
  finally { saving.value = false }
}

async function toggleActive(cls: ClassRow) {
  await supabase.from('classes').update({ is_active: !cls.is_active }).eq('id', cls.id)
  // await log(cls.is_active ? 'class_deactivated' : 'class_activated', 'class', cls.id)
  success(cls.is_active ? 'Class deactivated' : 'Class activated')
  await loadClasses()
}

async function openAssign(cls: ClassRow) {
  assignTarget.value = cls
  const [{ data: admins }, { data: checkers }] = await Promise.all([
    supabase.from('class_admins').select('user_id').eq('class_id', cls.id),
    supabase.from('class_checkers').select('user_id').eq('class_id', cls.id),
  ])
  assignedAdmins.value = new Set((admins ?? []).map(a => a.user_id))
  assignedCheckers.value = new Set((checkers ?? []).map(c => c.user_id))
  showAssign.value = true
}

function usersByRole(role: string) { return allUsers.value.filter(u => u.role === role) }
function isAssigned(role: string, uid: string) {
  return role === 'class_admin' ? assignedAdmins.value.has(uid) : assignedCheckers.value.has(uid)
}
function toggleAssign(role: string, uid: string) {
  const set = role === 'class_admin' ? assignedAdmins.value : assignedCheckers.value
  if (set.has(uid)) set.delete(uid); else set.add(uid)
}

async function saveAssignments() {
  if (!assignTarget.value) return
  saving.value = true
  const cid = assignTarget.value.id
  try {
    await Promise.all([
      supabase.from('class_admins').delete().eq('class_id', cid),
      supabase.from('class_checkers').delete().eq('class_id', cid),
    ])
    const adminRows = [...assignedAdmins.value].map(uid => ({ class_id: cid, user_id: uid }))
    const checkerRows = [...assignedCheckers.value].map(uid => ({ class_id: cid, user_id: uid }))
    if (adminRows.length) await supabase.from('class_admins').insert(adminRows)
    if (checkerRows.length) await supabase.from('class_checkers').insert(checkerRows)
    // await log('class_assignment_changed', 'class', cid)
    success('Assignments saved')
    showAssign.value = false
    await loadClasses()
  } catch { toastError('Failed to save assignments') }
  finally { saving.value = false }
}
</script>

<style scoped>
.dialog-enter-active, .dialog-leave-active { transition: opacity .2s; }
.dialog-enter-from, .dialog-leave-to       { opacity: 0; }
</style>
