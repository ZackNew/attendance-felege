-- ============================================================
-- CAMS — Seed first Superadmin
-- Run this manually after first deploy.
-- Replace the values below before running.
-- ============================================================

-- 1. Create the auth user via Supabase dashboard or this snippet:
--    (The Supabase dashboard > Auth > Users > Add user is the easiest way)
--
-- 2. Then update the user's metadata to grant superadmin role:

-- Replace <USER_UUID> with the actual UUID after creating via dashboard
update auth.users
set raw_user_meta_data = jsonb_build_object(
  'role', 'superadmin',
  'username', 'superadmin',
  'must_change_password', false
)
where id = '<USER_UUID>';
