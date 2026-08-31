-- ============================================
-- ClassMate AI — Rollback Initial Schema
-- ============================================
-- ⚠️ This destroys all data in the affected tables.

-- Drop triggers
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists set_updated_at on public.profiles;
drop trigger if exists set_updated_at on public.courses;
drop trigger if exists set_updated_at on public.lectures;

-- Drop functions
drop function if exists public.handle_new_user();
drop function if exists public.handle_updated_at();

-- Drop type
drop type if exists public.lecture_status;

-- Drop tables (cascades to policies and indexes)
drop table if exists public.recordings;
drop table if exists public.lectures;
drop table if exists public.courses;
drop table if exists public.profiles;
