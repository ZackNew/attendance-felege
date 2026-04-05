import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const admin = createClient(
    process.env.SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? '',
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (error) throw createError({ statusCode: 500, message: error.message })

  const users = data.users.map(u => ({
    id: u.id,
    email: u.email,
    username: u.user_metadata?.username ?? '',
    role: u.user_metadata?.role ?? '',
    isActive: u.user_metadata?.is_active !== false,
    mustChangePassword: u.user_metadata?.must_change_password === true,
    createdAt: u.created_at,
  }))

  return { users }
})
