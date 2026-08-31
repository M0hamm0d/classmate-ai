-- ============================================
-- ClassMate AI — Conversations & Messages
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor

-- ============================================
-- 1. CONVERSATIONS
-- ============================================
-- A conversation is tied to a lecture. Students can have multiple conversations per lecture.

create table public.conversations (
  id         uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.conversations is 'Chat conversations about a specific lecture';

-- Indexes
create index idx_conversations_lecture_id on public.conversations(lecture_id);
create index idx_conversations_user_id on public.conversations(user_id);

-- Updated_at trigger
create trigger set_updated_at
  before update on public.conversations
  for each row execute function public.handle_updated_at();

-- RLS
alter table public.conversations enable row level security;

create policy "Users can view own conversations"
  on public.conversations for select
  using (auth.uid() = user_id);

create policy "Users can create own conversations"
  on public.conversations for insert
  with check (auth.uid() = user_id);

create policy "Users can update own conversations"
  on public.conversations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own conversations"
  on public.conversations for delete
  using (auth.uid() = user_id);

-- ============================================
-- 2. MESSAGES
-- ============================================
-- Individual messages within a conversation.

create type public.message_role as enum ('user', 'assistant', 'system');

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            public.message_role not null,
  content         text not null default '',
  sources         jsonb not null default '[]',
  created_at      timestamptz not null default now()
);

comment on table public.messages is 'Messages within a lecture conversation';
comment on column public.messages.role is 'user | assistant | system';
comment on column public.messages.sources is 'JSON array of source references: [{ type: lecture|ai, text: string }]';

-- Indexes
create index idx_messages_conversation_id on public.messages(conversation_id);
create index idx_messages_user_id on public.messages(user_id);

-- RLS
alter table public.messages enable row level security;

create policy "Users can view own messages"
  on public.messages for select
  using (auth.uid() = user_id);

create policy "Users can create own messages"
  on public.messages for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own messages"
  on public.messages for delete
  using (auth.uid() = user_id);
