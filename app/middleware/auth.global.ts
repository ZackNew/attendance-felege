export default defineNuxtRouteMiddleware(async (to) => {
  const user = useSupabaseUser()
  const client = useSupabaseClient()
  const publicRoutes = ['/login']

  // In SPA mode, session is restored async from localStorage.
  // If user is null, check the actual session before deciding.
  if (!user.value) {
    const { data: { session } } = await client.auth.getSession()
    if (!session && !publicRoutes.includes(to.path)) {
      return navigateTo('/login')
    }
    if (!session) return // going to /login with no session — allow
    // Session exists but reactive hasn't updated yet — allow navigation to proceed;
    // the page's onMounted will have the session available
    if (!publicRoutes.includes(to.path)) return
  }

  if (publicRoutes.includes(to.path)) {
    // Already logged in → redirect to dashboard
    if (user.value) {
      const meta = user.value.user_metadata ?? {}
      if (meta.must_change_password) return navigateTo('/change-password')
      const role: string = meta.role ?? ''
      if (role === 'superadmin')  return navigateTo('/superadmin')
      if (role === 'class_admin') return navigateTo('/admin')
      if (role === 'checker')     return navigateTo('/checker')
    }
    return
  }

  // Not logged in → send to login
  if (!user.value) return navigateTo('/login')

  const meta = user.value.user_metadata ?? {}

  // Must change password → block all other routes
  if (meta.must_change_password && to.path !== '/change-password') {
    return navigateTo('/change-password')
  }

  // Role-based route guards
  const role: string = meta.role ?? ''
  if (to.path.startsWith('/superadmin') && role !== 'superadmin') {
    return navigateTo('/')
  }
  if (to.path.startsWith('/admin') && role !== 'class_admin') {
    return navigateTo('/')
  }
  if (to.path.startsWith('/checker') && role !== 'checker') {
    return navigateTo('/')
  }

  // Root redirect based on role
  if (to.path === '/') {
    if (role === 'superadmin')  return navigateTo('/superadmin')
    if (role === 'class_admin') return navigateTo('/admin')
    if (role === 'checker')     return navigateTo('/checker')
  }
})
