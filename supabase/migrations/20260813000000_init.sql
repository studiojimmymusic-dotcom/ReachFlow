-- ReachFlow MVP schema
-- Multi-tenant via workspaces + RLS

create extension if not exists "pgcrypto";

-- Enums
create type campaign_status as enum (
  'DRAFT',
  'DISCOVERING',
  'READY_FOR_REVIEW',
  'ACTIVE',
  'PAUSED',
  'COMPLETED',
  'ARCHIVED'
);

create type message_status as enum (
  'GENERATING',
  'GENERATED',
  'PENDING_REVIEW',
  'EDITED',
  'APPROVED',
  'REJECTED',
  'QUEUED',
  'SENDING',
  'SENT',
  'FAILED',
  'BOUNCED'
);

create type discovery_run_status as enum (
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED'
);

create type contact_type as enum ('email', 'phone', 'social', 'website');
create type message_channel as enum ('email', 'whatsapp', 'instagram', 'x', 'facebook', 'telegram');
create type message_direction as enum ('inbound', 'outbound');
create type outbound_job_status as enum ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- Workspaces
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index workspace_members_user_id_idx on public.workspace_members(user_id);

-- Campaigns
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  target text not null default '',
  location text not null default '',
  pitch text not null default '',
  cta text not null default '',
  tone text not null default 'casual',
  sources text[] not null default '{}',
  target_count integer not null default 50,
  daily_limit integer not null default 30,
  status campaign_status not null default 'DRAFT',
  channels message_channel[] not null default '{email}',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index campaigns_workspace_id_idx on public.campaigns(workspace_id);

-- Discovery runs
create table public.discovery_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  provider text not null,
  apify_run_id text,
  status discovery_run_status not null default 'PENDING',
  keyword text,
  result_count integer not null default 0,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index discovery_runs_campaign_id_idx on public.discovery_runs(campaign_id);

-- Prospects (workspace-scoped, reusable across campaigns)
create table public.prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  display_name text not null default '',
  summary text,
  category text,
  location_guess text,
  genres text[] not null default '{}',
  is_relevant boolean,
  confidence numeric(4,3),
  score integer,
  score_breakdown jsonb not null default '{}',
  personalization_facts jsonb not null default '[]',
  qualification_hash text,
  qualified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index prospects_workspace_id_idx on public.prospects(workspace_id);
create index prospects_score_idx on public.prospects(workspace_id, score desc nulls last);

create table public.prospect_contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  type contact_type not null,
  value text not null,
  normalized_value text not null,
  platform text,
  url text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  unique (workspace_id, type, normalized_value)
);

create index prospect_contacts_prospect_id_idx on public.prospect_contacts(prospect_id);
create unique index prospect_contacts_social_dedupe_idx
  on public.prospect_contacts(workspace_id, platform, normalized_value)
  where type = 'social' and platform is not null;

create table public.prospect_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  discovery_run_id uuid references public.discovery_runs(id) on delete set null,
  source text not null,
  source_url text,
  source_data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index prospect_sources_prospect_id_idx on public.prospect_sources(prospect_id);

create table public.campaign_prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  selected boolean not null default false,
  status text not null default 'discovered',
  qualification_snapshot jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, prospect_id)
);

create index campaign_prospects_campaign_id_idx on public.campaign_prospects(campaign_id);

-- Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  campaign_prospect_id uuid references public.campaign_prospects(id) on delete set null,
  channel message_channel not null default 'email',
  status message_status not null default 'GENERATING',
  subject text,
  body text not null default '',
  personalization_facts jsonb not null default '[]',
  validation_result jsonb not null default '{}',
  provider text,
  provider_message_id text,
  idempotency_key text unique,
  reply_to text,
  error_message text,
  approved_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index messages_campaign_id_idx on public.messages(campaign_id);
create index messages_status_idx on public.messages(workspace_id, status);

create table public.outbound_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade unique,
  status outbound_job_status not null default 'PENDING',
  attempts integer not null default 0,
  scheduled_for timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index outbound_jobs_queue_idx on public.outbound_jobs(status, scheduled_for);

create table public.message_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  provider text not null,
  event_type text not null,
  provider_event_id text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create unique index message_events_provider_event_id_idx
  on public.message_events(provider, provider_event_id)
  where provider_event_id is not null;

-- Conversations (unified inbox shape)
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  prospect_id uuid references public.prospects(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete set null,
  channel message_channel not null default 'email',
  subject text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid references public.messages(id) on delete set null,
  direction message_direction not null,
  channel message_channel not null default 'email',
  provider text,
  provider_message_id text,
  subject text,
  body text not null default '',
  status text,
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index conversation_messages_conversation_id_idx on public.conversation_messages(conversation_id);

-- Suppression + audit
create table public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel message_channel not null default 'email',
  value text not null,
  normalized_value text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, channel, normalized_value)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Helper: membership check
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws_id and m.user_id = auth.uid()
  );
$$;

-- Auto-create personal workspace on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ws_id uuid;
  base_slug text;
  final_slug text;
begin
  base_slug := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9]+', '-', 'g'));
  if base_slug is null or base_slug = '' then
    base_slug := 'user';
  end if;
  final_slug := base_slug || '-' || substr(replace(new.id::text, '-', ''), 1, 8);

  insert into public.workspaces (name, slug)
  values (coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'My Workspace'), final_slug)
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function public.set_updated_at();
create trigger prospects_updated_at before update on public.prospects
  for each row execute function public.set_updated_at();
create trigger campaign_prospects_updated_at before update on public.campaign_prospects
  for each row execute function public.set_updated_at();
create trigger messages_updated_at before update on public.messages
  for each row execute function public.set_updated_at();
create trigger outbound_jobs_updated_at before update on public.outbound_jobs
  for each row execute function public.set_updated_at();
create trigger conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

-- RLS
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.campaigns enable row level security;
alter table public.discovery_runs enable row level security;
alter table public.prospects enable row level security;
alter table public.prospect_contacts enable row level security;
alter table public.prospect_sources enable row level security;
alter table public.campaign_prospects enable row level security;
alter table public.messages enable row level security;
alter table public.outbound_jobs enable row level security;
alter table public.message_events enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.suppression_list enable row level security;
alter table public.audit_logs enable row level security;

create policy workspaces_select on public.workspaces for select
  using (public.is_workspace_member(id));
create policy workspaces_update on public.workspaces for update
  using (public.is_workspace_member(id));

create policy workspace_members_select on public.workspace_members for select
  using (public.is_workspace_member(workspace_id));

create policy campaigns_all on public.campaigns for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy discovery_runs_all on public.discovery_runs for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy prospects_all on public.prospects for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy prospect_contacts_all on public.prospect_contacts for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy prospect_sources_all on public.prospect_sources for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy campaign_prospects_all on public.campaign_prospects for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy messages_all on public.messages for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy outbound_jobs_all on public.outbound_jobs for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy message_events_all on public.message_events for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy conversations_all on public.conversations for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy conversation_messages_all on public.conversation_messages for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy suppression_list_all on public.suppression_list for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy audit_logs_select on public.audit_logs for select
  using (workspace_id is null or public.is_workspace_member(workspace_id));
create policy audit_logs_insert on public.audit_logs for insert
  with check (workspace_id is null or public.is_workspace_member(workspace_id));
