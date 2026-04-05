export type UserRole = 'superadmin' | 'class_admin' | 'checker'

export interface AppUser {
  id: string
  email: string
  username: string
  role: UserRole
  mustChangePassword: boolean
  isActive: boolean
}

export function useAuth() {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()

  const appUser = computed<AppUser | null>(() => {
    if (!user.value) return null
    const meta = user.value.user_metadata ?? {}
    return {
      id: user.value.id,
      email: user.value.email ?? '',
      username: meta.username ?? '',
      role: meta.role ?? 'checker',
      mustChangePassword: meta.must_change_password ?? false,
      isActive: meta.is_active !== false,
    }
  })

  const isSuper = computed(() => appUser.value?.role === 'superadmin')
  const isClassAdmin = computed(() => appUser.value?.role === 'class_admin')
  const isChecker = computed(() => appUser.value?.role === 'checker')

  async function signIn(username: string, password: string) {
    const email = `${username}@cams.internal`
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  async function signOut() {
    await supabase.auth.signOut()
    await navigateTo('/login')
  }

  async function changePassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      data: { must_change_password: false },
    })
    if (error) throw error
  }

  function roleDashboard(role?: UserRole): string {
    switch (role ?? appUser.value?.role) {
      case 'superadmin':  return '/superadmin'
      case 'class_admin': return '/admin'
      case 'checker':     return '/checker'
      default:            return '/login'
    }
  }

  return { appUser, isSuper, isClassAdmin, isChecker, signIn, signOut, changePassword, roleDashboard }
}
