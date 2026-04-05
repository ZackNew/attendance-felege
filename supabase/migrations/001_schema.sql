-- ============================================================
-- CAMS v1.0 — Database Schema
-- ============================================================

-- Enable pg_cron for scheduled auto-absent job
create extension if not exists pg_cron;

-- ============================================================
-- TABLES
-- ============================================================

-- Classes
create table if not exists public.classes (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  is_active    boolean not null default true,
  created_by   uuid references auth.users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Junction: class admins (many-to-many)
create table if not exists public.class_admins (
  class_id  uuid not null references public.classes(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  primary key (class_id, user_id)
);

-- Junction: class checkers (many-to-many)
create table if not exists public.class_checkers (
  class_id  uuid not null references public.classes(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  primary key (class_id, user_id)
);

-- Students
create table if not exists public.students (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  student_id  text not null,  -- custom human-assigned ID, unique per class
  name        text not null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (class_id, student_id)
);

-- Sessions
create table if not exists public.sessions (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.classes(id) on delete cascade,
  start_time      timestamptz not null,
  duration_hours  numeric(4,2) not null default 1,
  grace_minutes   integer not null default 5,
  is_recurring    boolean not null default false,
  recurring_parent_id uuid references public.sessions(id),
  is_cancelled    boolean not null default false,
  is_locked       boolean not null default false,
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Attendance
create table if not exists public.attendance (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions(id) on delete cascade,
  student_id  uuid not null references public.students(id) on delete cascade,
  status      text not null check (status in ('present', 'late', 'absent')),
  marked_at   timestamptz,
  marked_by   uuid references auth.users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (session_id, student_id)
);

-- Audit Logs
create table if not exists public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references auth.users(id),
  action      text not null,
  entity      text not null,
  entity_id   text,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_students_class_id on public.students(class_id);
create index if not exists idx_sessions_class_id on public.sessions(class_id);
create index if not exists idx_sessions_start_time on public.sessions(start_time);
create index if not exists idx_attendance_session_id on public.attendance(session_id);
create index if not exists idx_attendance_student_id on public.attendance(student_id);
create index if not exists idx_audit_logs_actor_id on public.audit_logs(actor_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Returns current user's role from JWT metadata
create or replace function public.get_my_role()
returns text language sql stable security definer as $$
  select coalesce(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    (auth.jwt() -> 'app_metadata' ->> 'role')
  );
$$;

-- Returns current user's id
create or replace function public.get_my_id()
returns uuid language sql stable security definer as $$
  select auth.uid();
$$;

-- Check if current user is superadmin
create or replace function public.is_superadmin()
returns boolean language sql stable security definer as $$
  select public.get_my_role() = 'superadmin';
$$;

-- Check if current user is class admin for a given class
create or replace function public.is_class_admin_for(p_class_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.class_admins
    where class_id = p_class_id and user_id = auth.uid()
  );
$$;

-- Check if current user is checker for a given class
create or replace function public.is_checker_for(p_class_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.class_checkers
    where class_id = p_class_id and user_id = auth.uid()
  );
$$;

-- Computed end_time for a session
create or replace function public.session_end_time(p_session_id uuid)
returns timestamptz language sql stable security definer as $$
  select start_time + (duration_hours * interval '1 hour')
  from public.sessions where id = p_session_id;
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.classes        enable row level security;
alter table public.class_admins   enable row level security;
alter table public.class_checkers enable row level security;
alter table public.students       enable row level security;
alter table public.sessions       enable row level security;
alter table public.attendance     enable row level security;
alter table public.audit_logs     enable row level security;

-- CLASSES --
create policy "superadmin full access on classes"
  on public.classes for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "class_admin read own classes"
  on public.classes for select to authenticated
  using (
    public.get_my_role() = 'class_admin'
    and exists (select 1 from public.class_admins where class_id = id and user_id = auth.uid())
  );

create policy "checker read own classes"
  on public.classes for select to authenticated
  using (
    public.get_my_role() = 'checker'
    and exists (select 1 from public.class_checkers where class_id = id and user_id = auth.uid())
  );

-- CLASS_ADMINS --
create policy "superadmin full access on class_admins"
  on public.class_admins for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "class_admin read own assignments"
  on public.class_admins for select to authenticated
  using (user_id = auth.uid());

-- CLASS_CHECKERS --
create policy "superadmin full access on class_checkers"
  on public.class_checkers for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "checker read own assignments"
  on public.class_checkers for select to authenticated
  using (user_id = auth.uid());

-- STUDENTS --
create policy "superadmin full access on students"
  on public.students for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "class_admin crud own class students"
  on public.students for all to authenticated
  using (public.is_class_admin_for(class_id))
  with check (public.is_class_admin_for(class_id));

create policy "checker read own class students"
  on public.students for select to authenticated
  using (public.is_checker_for(class_id));

-- SESSIONS --
create policy "superadmin full access on sessions"
  on public.sessions for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "class_admin crud own class sessions"
  on public.sessions for all to authenticated
  using (public.is_class_admin_for(class_id))
  with check (public.is_class_admin_for(class_id));

create policy "checker read own class sessions"
  on public.sessions for select to authenticated
  using (public.is_checker_for(class_id));

-- ATTENDANCE --
create policy "superadmin full access on attendance"
  on public.attendance for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

create policy "class_admin read own class attendance"
  on public.attendance for select to authenticated
  using (
    exists (
      select 1 from public.sessions s
      where s.id = session_id and public.is_class_admin_for(s.class_id)
    )
  );

create policy "checker insert and update own class attendance"
  on public.attendance for all to authenticated
  using (
    exists (
      select 1 from public.sessions s
      where s.id = session_id and public.is_checker_for(s.class_id)
    )
  )
  with check (
    exists (
      select 1 from public.sessions s
      where s.id = session_id and public.is_checker_for(s.class_id)
    )
  );

-- AUDIT_LOGS --
create policy "superadmin read audit logs"
  on public.audit_logs for select to authenticated
  using (public.is_superadmin());

create policy "any authenticated user can insert audit logs"
  on public.audit_logs for insert to authenticated
  with check (actor_id = auth.uid());

-- ============================================================
-- AUTO-ABSENT: mark absent when session window closes
-- Called by Edge Function / pg_cron every 15 minutes
-- ============================================================
create or replace function public.auto_mark_absent()
returns void language plpgsql security definer as $$
declare
  v_session record;
begin
  for v_session in
    select s.id as session_id, s.class_id,
           s.start_time + (s.duration_hours * interval '1 hour') as end_time
    from public.sessions s
    where s.is_cancelled = false
      and s.is_locked = false
      and (s.start_time + (s.duration_hours * interval '1 hour') + interval '1 hour') <= now()
  loop
    -- Insert absent for every student in class who was not marked
    insert into public.attendance (session_id, student_id, status, marked_at)
    select v_session.session_id, st.id, 'absent', now()
    from public.students st
    where st.class_id = v_session.class_id
      and st.is_active = true
      and not exists (
        select 1 from public.attendance a
        where a.session_id = v_session.session_id and a.student_id = st.id
      )
    on conflict (session_id, student_id) do nothing;

    -- Lock the session
    update public.sessions set is_locked = true, updated_at = now()
    where id = v_session.session_id;
  end loop;
end;
$$;

-- Schedule auto_mark_absent every 15 minutes via pg_cron
select cron.schedule(
  'auto-mark-absent',
  '*/15 * * * *',
  $$ select public.auto_mark_absent(); $$
);
