<template>
  <div>
    <SharedPageHeader title="Users">
      <button class="btn-primary" @click="openCreate">+ New User</button>
    </SharedPageHeader>

    <!-- Filters -->
    <div class="flex gap-2 mb-4 flex-wrap">
      <select v-model="filterRole" class="input w-auto text-sm">
        <option value="">All Roles</option>
        <option value="superadmin">Superadmin</option>
        <option value="class_admin">Class Admin</option>
        <option value="checker">Checker</option>
      </select>
      <select v-model="filterActive" class="input w-auto text-sm">
        <option value="">All Status</option>
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </select>
    </div>

    <SharedSkeletonList v-if="pending" />

    <div v-else-if="filteredUsers.length === 0">
      <SharedEmptyState icon="👤" message="No users found." />
    </div>

    <ul v-else class="space-y-3">
      <li v-for="u in filteredUsers" :key="u.id" class="card flex items-center justify-between gap-4">
        <div>
          <p class="font-medium text-gray-900">{{ u.username }}</p>
          <div class="flex items-center gap-2 mt-1">
            <span class="badge-purple">{{ roleLabel(u.role) }}</span>
            <span :class="u.isActive ? 'badge-green' : 'badge-gray'">{{ u.isActive ? 'Active' : 'Inactive' }}</span>
            <span v-if="u.mustChangePassword" class="badge-yellow">Pwd Reset</span>
          </div>
        </div>
        <div class="flex gap-2 shrink-0">
          <button class="btn-secondary text-xs py-1.5 px-3" @click="openEdit(u)">Edit</button>
          <button class="btn-secondary text-xs py-1.5 px-3" @click="openReset(u)">Reset Pwd</button>
        </div>
      </li>
    </ul>

    <!-- Create/Edit Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showModal = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 class="text-base font-semibold">{{ editTarget ? 'Edit User' : 'New User' }}</h3>
            <div>
              <label class="label">Username</label>
              <input v-model="form.username" class="input" :disabled="!!editTarget" />
            </div>
            <div>
              <label class="label">Role</label>
              <select v-model="form.role" class="input">
                <option value="superadmin">Superadmin</option>
                <option value="class_admin">Class Admin</option>
                <option value="checker">Checker</option>
              </select>
            </div>
            <div v-if="!editTarget">
              <label class="label">Temporary Password</label>
              <input v-model="form.tempPassword" class="input" type="text" placeholder="Min 8 chars" />
            </div>
            <div v-if="form.role !== 'superadmin'">
              <label class="label">Assign Classes</label>
              <div class="space-y-1 max-h-48 overflow-y-auto border rounded-lg p-2">
                <label
                  v-for="cls in activeClasses" :key="cls.id"
                  class="flex items-center gap-2 p-1.5 rounded hover:bg-gray-50 cursor-pointer"
                >
                  <input type="checkbox" class="rounded" :checked="form.classIds.includes(cls.id)" @change="toggleClass(cls.id)" />
                  <span class="text-sm">{{ cls.name }}</span>
                </label>
              </div>
            </div>
            <div v-if="editTarget">
              <label class="flex items-center gap-2 cursor-pointer">
                <input v-model="form.isActive" type="checkbox" class="rounded" />
                <span class="text-sm font-medium text-gray-700">Active</span>
              </label>
            </div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showModal = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="saveUser">
                {{ saving ? 'Saving…' : 'Save' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Reset Password Modal -->
    <Teleport to="body">
      <Transition name="dialog">
        <div v-if="showReset" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/40" @click="showReset = false" />
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 class="text-base font-semibold">Reset Password — {{ resetTarget?.username }}</h3>
            <div>
              <label class="label">New Temporary Password</label>
              <input v-model="resetPassword" class="input" type="text" placeholder="Min 8 chars" />
            </div>
            <div class="flex gap-3 justify-end">
              <button class="btn-secondary" @click="showReset = false">Cancel</button>
              <button class="btn-primary" :disabled="saving" @click="doReset">
                {{ saving ? 'Saving…' : 'Reset' }}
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

interface UserRow {
  id: string; username: string; role: string
  isActive: boolean; mustChangePassword: boolean
}

const supabase = useSupabaseClient() as any
// const { log } = useAudit()
const { success, error: toastError } = useToast()

const users = ref<UserRow[]>([])
const activeClasses = ref<{ id: string; name: string }[]>([])
const pending = ref(true)
const saving = ref(false)

const filterRole = ref('')
const filterActive = ref('')

const showModal = ref(false)
const editTarget = ref<UserRow | null>(null)
const form = reactive({
  username: '', role: 'checker', tempPassword: '', classIds: [] as string[], isActive: true,
})

const showReset = ref(false)
const resetTarget = ref<UserRow | null>(null)
const resetPassword = ref('')

const filteredUsers = computed(() => users.value.filter(u => {
  if (filterRole.value && u.role !== filterRole.value) return false
  if (filterActive.value !== '' && String(u.isActive) !== filterActive.value) return false
  return true
}))

async function loadData() {
  const [usersData, { data: cls }] = await Promise.all([
    $fetch('/api/admin/users/list') as Promise<{ users: UserRow[] }>,
    supabase.from('classes').select('id, name').eq('is_active', true).order('name'),
  ])
  users.value = usersData.users
  activeClasses.value = cls ?? []
  pending.value = false
}

onMounted(loadData)

function roleLabel(r: string) {
  return r === 'superadmin' ? 'Superadmin' : r === 'class_admin' ? 'Class Admin' : 'Checker'
}

function openCreate() {
  editTarget.value = null
  Object.assign(form, { username: '', role: 'checker', tempPassword: '', classIds: [], isActive: true })
  showModal.value = true
}

async function openEdit(u: UserRow) {
  editTarget.value = u
  const table = u.role === 'class_admin' ? 'class_admins' : 'class_checkers'
  const { data: assigned } = await supabase.from(table).select('class_id').eq('user_id', u.id)
  Object.assign(form, {
    username: u.username, role: u.role, tempPassword: '', isActive: u.isActive,
    classIds: (assigned ?? []).map(a => a.class_id),
  })
  showModal.value = true
}

function toggleClass(cid: string) {
  const idx = form.classIds.indexOf(cid)
  if (idx >= 0) form.classIds.splice(idx, 1); else form.classIds.push(cid)
}

async function saveUser() {
  saving.value = true
  try {
    if (editTarget.value) {
      await $fetch('/api/admin/users/update', {
        method: 'POST',
        body: {
          userId: editTarget.value.id,
          username: form.username,
          role: form.role,
          isActive: form.isActive,
          classIds: form.classIds,
        },
      })
      // await log('user_edited', 'user', editTarget.value.id, { role: form.role })
      success('User updated')
    } else {
      const result = await $fetch('/api/admin/users/create', {
        method: 'POST',
        body: { username: form.username, role: form.role, classIds: form.classIds, tempPassword: form.tempPassword },
      }) as { userId: string }
      // await log('user_created', 'user', result.userId, { role: form.role, username: form.username })
      success('User created')
    }
    showModal.value = false
    await loadData()
  } catch (e: unknown) {
    toastError(e instanceof Error ? e.message : 'Failed to save user')
  } finally { saving.value = false }
}

function openReset(u: UserRow) { resetTarget.value = u; resetPassword.value = ''; showReset.value = true }

async function doReset() {
  if (!resetTarget.value) return
  saving.value = true
  try {
    await $fetch('/api/admin/users/update', {
      method: 'POST',
      body: {
        userId: resetTarget.value.id,
        username: resetTarget.value.username,
        role: resetTarget.value.role,
        isActive: resetTarget.value.isActive,
        resetPassword: true,
        tempPassword: resetPassword.value,
      },
    })
    // await log('password_reset', 'user', resetTarget.value.id)
    success('Password reset — user must change on next login')
    showReset.value = false
    await loadData()
  } catch { toastError('Failed to reset password') }
  finally { saving.value = false }
}
</script>

<style scoped>
.dialog-enter-active, .dialog-leave-active { transition: opacity .2s; }
.dialog-enter-from, .dialog-leave-to       { opacity: 0; }
</style>
