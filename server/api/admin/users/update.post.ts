import { createClient } from '@supabase/supabase-js'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { userId, username, role, isActive, resetPassword, tempPassword, classIds } = body

  const admin = createClient(
    process.env.SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? '',
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const updatePayload: Record<string, unknown> = {
    user_metadata: {
      username,
      role,
      is_active: isActive,
      must_change_password: resetPassword ? true : undefined,
    },
  }
  if (resetPassword && tempPassword) {
    (updatePayload as Record<string, unknown>).password = tempPassword
  }

  const { error } = await admin.auth.admin.updateUserById(userId, updatePayload)
  if (error) throw createError({ statusCode: 400, message: error.message })

  // Re-sync class assignments if provided
  if (classIds !== undefined) {
    const tables = ['class_admins', 'class_checkers']
    for (const tbl of tables) {
      await admin.from(tbl).delete().eq('user_id', userId)
    }
    if (classIds.length) {
      const table = role === 'class_admin' ? 'class_admins' : 'class_checkers'
      const rows = classIds.map((cid: string) => ({ class_id: cid, user_id: userId }))
      await admin.from(table).insert(rows)
    }
  }

  return { ok: true }
})
