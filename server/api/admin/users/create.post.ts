import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { username, role, classIds, tempPassword } = body

  // Service role client — bypasses RLS
  const admin = createClient(
    process.env.SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? '',
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const email = `${username}@cams.internal`

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: tempPassword,
    user_metadata: {
      username,
      role,
      must_change_password: true,
      is_active: true,
    },
    email_confirm: true,
  })

  if (error) throw createError({ statusCode: 400, message: error.message })

  const userId = data.user.id

  // Assign classes
  if (classIds?.length) {
    const table = role === 'class_admin' ? 'class_admins' : 'class_checkers'
    const rows = classIds.map((cid: string) => ({ class_id: cid, user_id: userId }))
    await admin.from(table).insert(rows)
  }

  return { userId }
})
