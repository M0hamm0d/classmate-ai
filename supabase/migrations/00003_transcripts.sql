-- ============================================
-- ClassMate AI — Transcripts Table
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor
-- Or via: supabase db push

create table public.transcripts (
  id         uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  content    text not null default '',
  segments   jsonb not null default '[]',
  status     text not null default 'processing',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.transcripts is 'Transcripts for lectures, with timestamped segments';

comment on column public.transcripts.content is 'Full plain-text transcript';
comment on column public.transcripts.segments is 'JSON array of { start: float, end: float, text: string }';
comment on column public.transcripts.status is 'processing | ready | failed';

-- Index for looking up transcript by lecture
create index idx_transcripts_lecture_id on public.transcripts(lecture_id);
create index idx_transcripts_user_id on public.transcripts(user_id);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.transcripts
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.transcripts enable row level security;

create policy "Users can view own transcripts"
  on public.transcripts for select
  using (auth.uid() = user_id);

create policy "Users can create own transcripts"
  on public.transcripts for insert
  with check (auth.uid() = user_id);

create policy "Users can update own transcripts"
  on public.transcripts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own transcripts"
  on public.transcripts for delete
  using (auth.uid() = user_id);
