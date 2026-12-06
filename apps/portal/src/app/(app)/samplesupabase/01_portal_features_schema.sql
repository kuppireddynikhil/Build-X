-- =============================================================================
-- BuildX Student Portal — Self-Contained Schema, Functions, Triggers, RLS & Realtime
--
-- Safe to run on a BRAND-NEW Supabase project OR an existing BuildX database.
-- Covers all tables & policies required by:
--   1. Edit Profile (/settings): profiles, skills, profile_skills, set_my_profile_skills
--   2. Certificates (/certificates): certificate_templates, certificates, certificate_verifications, verify_certificate
--   3. Events (/events & /events/[slug]): events, event_registrations, event_checkins
--   4. Guidance & Mentors (/mentors & admin /tickets): support_tickets, ticket_messages, mark_ticket_read
--   5. Auth, RBAC, Notifications & Audit: roles, permissions, user_roles, notifications, outbox, audit_logs
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists authz;
grant usage on schema authz to anon, authenticated, service_role, supabase_auth_admin;

-- -----------------------------------------------------------------------------
-- 1. Enums (idempotent)
-- -----------------------------------------------------------------------------
do $$
begin
  create type public.app_role as enum (
    'super_admin', 'admin', 'principal', 'hod', 'faculty_mentor', 'reviewer', 'club_lead', 'student', 'partner'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.project_status as enum (
    'draft', 'submitted', 'under_review', 'revision_required', 'approved', 'published', 'featured', 'rejected', 'archived'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.project_kind as enum ('solo', 'team');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.member_role as enum ('lead', 'member');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.event_type as enum ('hackathon', 'workshop', 'talk', 'demo_day', 'meetup', 'competition', 'other');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.registration_status as enum ('registered', 'waitlisted', 'cancelled', 'attended');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.content_status as enum ('draft', 'in_review', 'scheduled', 'published', 'archived');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_status as enum ('open', 'pending', 'resolved', 'closed');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.ticket_priority as enum ('low', 'normal', 'high', 'urgent');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.certificate_status as enum ('valid', 'revoked');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.profile_visibility as enum ('public', 'campus', 'private');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.account_status as enum ('pending', 'active', 'suspended');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.outbox_status as enum ('pending', 'processing', 'sent', 'failed', 'dead');
exception when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- 2. Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Core academic, identity, and RBAC tables
-- -----------------------------------------------------------------------------
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null unique,
  city text,
  website text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions (id) on delete cascade,
  name text not null,
  code text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, code)
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  full_name text,
  handle text unique check (handle ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$'),
  avatar_url text,
  bio text check (char_length(bio) <= 500),
  institution_id uuid references public.institutions (id) on delete set null,
  department_id uuid references public.departments (id) on delete set null,
  graduation_year int check (graduation_year between 2000 and 2100),
  roll_number text,
  github_url text,
  linkedin_url text,
  portfolio_url text,
  visibility public.profile_visibility not null default 'campus',
  open_to_collab boolean not null default false,
  status public.account_status not null default 'active',
  is_external boolean not null default false,
  consent_at timestamptz,
  onboarded_at timestamptz,
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table public.profiles add column if not exists portfolio_url text;
alter table public.profiles drop constraint if exists profiles_portfolio_url_scheme;
alter table public.profiles add constraint profiles_portfolio_url_scheme
  check (portfolio_url is null or portfolio_url ~* '^https?://');

create table if not exists public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (profile_id, skill_id)
);

create table if not exists public.allowed_email_domains (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique check (domain = lower(domain)),
  institution_id uuid references public.institutions (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.external_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  role public.app_role not null default 'partner',
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  key public.app_role not null unique,
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+:[a-z_]+$'),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role public.app_role not null references public.roles (key) on delete cascade,
  permission text not null references public.permissions (key) on delete cascade,
  created_at timestamptz not null default now(),
  unique (role, permission)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null references public.roles (key),
  department_id uuid references public.departments (id) on delete cascade,
  institution_id uuid references public.institutions (id) on delete cascade,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (user_id, role, department_id)
);

-- Minimal projects + project_members tables (used by HomePage and certificates.project_id)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 3 and 100),
  tagline text not null check (char_length(tagline) <= 160),
  kind public.project_kind not null default 'solo',
  status public.project_status not null default 'draft',
  owner_id uuid not null references public.profiles (id) on delete restrict,
  department_id uuid not null references public.departments (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, profile_id)
);

-- -----------------------------------------------------------------------------
-- 4. Events, Certificates, Guidance/Support Tickets, Notifications & Audit
-- -----------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  type public.event_type not null default 'other',
  summary text,
  description_html text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text,
  is_online boolean not null default false,
  capacity int check (capacity > 0),
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  registration_url text,
  cover_url text,
  status public.content_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_at >= starts_at)
);

alter table public.events add column if not exists registration_url text;
alter table public.events drop constraint if exists events_registration_url_scheme;
alter table public.events add constraint events_registration_url_scheme
  check (registration_url is null or registration_url ~* '^https?://');

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  status public.registration_status not null default 'registered',
  ticket_code text not null unique default encode(extensions.gen_random_bytes(9), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, profile_id)
);

create table if not exists public.event_checkins (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.event_registrations (id) on delete cascade,
  checked_in_by uuid references public.profiles (id) on delete set null,
  checked_in_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.certificate_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  background_url text,
  width int not null default 842,
  height int not null default 595,
  fields jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  template_id uuid not null references public.certificate_templates (id) on delete restrict,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  recipient_name text not null,
  title text not null,
  event_id uuid references public.events (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  hash text not null,
  pdf_key text,
  status public.certificate_status not null default 'valid',
  issued_by uuid references public.profiles (id) on delete set null,
  issued_at timestamptz not null default now(),
  emailed_at timestamptz,
  revoked_at timestamptz,
  revoked_reason text,
  revoked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.certificate_verifications (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid not null references public.certificates (id) on delete cascade,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  subject text not null,
  kind text not null default 'support' check (kind in ('support', 'guidance')),
  category text,
  status public.ticket_status not null default 'open',
  priority public.ticket_priority not null default 'normal',
  source text not null default 'portal' check (source in ('portal', 'email', 'web')),
  requester_id uuid references public.profiles (id) on delete set null,
  requester_email text not null,
  assignee_id uuid references public.profiles (id) on delete set null,
  thread_id uuid,
  sla_due_at timestamptz not null default now() + interval '48 hours',
  last_message_at timestamptz not null default now(),
  requester_last_read_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_tickets
  add column if not exists kind text not null default 'support' check (kind in ('support', 'guidance')),
  add column if not exists category text,
  add column if not exists last_message_at timestamptz not null default now(),
  add column if not exists requester_last_read_at timestamptz not null default now();

create index if not exists support_tickets_requester_kind_idx
  on public.support_tickets (requester_id, kind, last_message_at desc);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  href text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null,
  in_app boolean not null default true,
  email boolean not null default true,
  digest boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, event_type)
);

create table if not exists public.outbox (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('email', 'webhook', 'digest')),
  payload jsonb not null,
  idempotency_key text not null unique,
  status public.outbox_status not null default 'pending',
  attempts int not null default 0,
  max_attempts int not null default 8,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  locked_at timestamptz,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text,
  impersonator_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. Views, AuthZ Helpers, RPCs & Triggers
-- -----------------------------------------------------------------------------
create or replace view public.public_profiles
with (security_invoker = false) as
  select id, handle, full_name, avatar_url, bio, department_id, graduation_year,
         github_url, linkedin_url, portfolio_url, open_to_collab
  from public.profiles
  where visibility = 'public' and deleted_at is null and status = 'active' and handle is not null;

grant select on public.public_profiles to anon, authenticated;

create or replace function authz.has_role(p_role public.app_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role = p_role);
$$;

create or replace function authz.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role in ('super_admin', 'admin'));
$$;

create or replace function authz.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = auth.uid() and ur.role not in ('student', 'partner'));
$$;

create or replace function authz.has_permission(p_permission text, p_department_id uuid default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role = ur.role
    where ur.user_id = auth.uid()
      and rp.permission = p_permission
      and (ur.department_id is null or p_department_id is null or ur.department_id = p_department_id)
  );
$$;

create or replace function authz.my_email()
returns text language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

grant execute on all functions in schema authz to anon, authenticated, service_role;

create or replace function public.get_my_access()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'roles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'role', ur.role,
        'department_id', ur.department_id,
        'institution_id', ur.institution_id,
        'permissions', coalesce((select jsonb_agg(rp.permission) from public.role_permissions rp where rp.role = ur.role), '[]'::jsonb)
      ))
      from public.user_roles ur where ur.user_id = auth.uid()
    ), '[]'::jsonb),
    'permissions', coalesce((
      select jsonb_agg(distinct rp.permission)
      from public.user_roles ur join public.role_permissions rp on rp.role = ur.role
      where ur.user_id = auth.uid()
    ), '[]'::jsonb)
  );
$$;
revoke execute on function public.get_my_access() from anon;
grant execute on function public.get_my_access() to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(new.email);
  v_invite public.external_invites;
  v_institution uuid;
begin
  select d.institution_id into v_institution
  from public.allowed_email_domains d
  where d.is_active and (split_part(v_email, '@', 2) = d.domain or split_part(v_email, '@', 2) like '%.' || d.domain)
  limit 1;

  select * into v_invite from public.external_invites i where i.email = v_email and i.accepted_at is null;

  insert into public.profiles (id, email, full_name, avatar_url, institution_id, is_external)
  values (
    new.id,
    v_email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    v_institution,
    v_invite.id is not null and v_institution is null
  )
  on conflict (id) do nothing;

  if v_invite.id is not null then
    insert into public.user_roles (user_id, role) values (new.id, v_invite.role) on conflict do nothing;
    update public.external_invites set accepted_at = now() where id = v_invite.id;
  else
    insert into public.user_roles (user_id, role) values (new.id, 'student') on conflict do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_profile_columns()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not authz.has_permission('students:write') then
    new.email := old.email;
    new.status := old.status;
    new.is_external := old.is_external;
    new.institution_id := old.institution_id;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

create or replace function public.set_my_profile_skills(p_skill_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ids uuid[] := coalesce(p_skill_ids, array[]::uuid[]);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  delete from public.profile_skills
   where profile_id = v_uid
     and not (skill_id = any(v_ids));

  insert into public.profile_skills (profile_id, skill_id)
  select v_uid, s.id
  from public.skills s
  where s.id = any(v_ids)
  on conflict (profile_id, skill_id) do nothing;
end;
$$;
revoke execute on function public.set_my_profile_skills(uuid[]) from anon;
grant execute on function public.set_my_profile_skills(uuid[]) to authenticated;

create or replace function public.verify_certificate(p_code text, p_ip_hash text default null, p_user_agent text default null)
returns table (
  code text,
  recipient_name text,
  title text,
  issued_at timestamptz,
  status public.certificate_status,
  revoked_at timestamptz,
  event_title text,
  project_title text,
  hash text
)
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select c.id into v_id from public.certificates c where c.code = upper(p_code);
  if v_id is null then return; end if;

  insert into public.certificate_verifications (certificate_id, ip_hash, user_agent)
  values (v_id, p_ip_hash, left(p_user_agent, 300));

  return query
  select c.code, c.recipient_name, c.title, c.issued_at, c.status, c.revoked_at, e.title, p.title, c.hash
  from public.certificates c
  left join public.events e on e.id = c.event_id
  left join public.projects p on p.id = c.project_id
  where c.id = v_id;
end;
$$;
grant execute on function public.verify_certificate(text, text, text) to anon, authenticated;

create or replace function public.sync_ticket_last_message()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not new.is_internal then
    update public.support_tickets
       set last_message_at = greatest(last_message_at, new.created_at),
           requester_last_read_at = case
             when new.author_id is not null and new.author_id = requester_id
               then greatest(requester_last_read_at, new.created_at)
             else requester_last_read_at
           end
     where id = new.ticket_id;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_ticket_last_message on public.ticket_messages;
create trigger sync_ticket_last_message
  after insert on public.ticket_messages
  for each row execute function public.sync_ticket_last_message();

create or replace function public.mark_ticket_read(p_ticket_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  update public.support_tickets
     set requester_last_read_at = now()
   where id = p_ticket_id
     and requester_id = auth.uid();
end;
$$;
revoke execute on function public.mark_ticket_read(uuid) from anon;
grant execute on function public.mark_ticket_read(uuid) to authenticated;

create or replace function public.enqueue_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text default null,
  p_href text default null,
  p_data jsonb default '{}'::jsonb,
  p_email_template text default null,
  p_email_props jsonb default '{}'::jsonb,
  p_dedupe_key text default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pref public.notification_preferences;
  v_in_app boolean := true;
  v_email boolean := true;
  v_profile public.profiles;
  v_key text := coalesce(p_dedupe_key, gen_random_uuid()::text);
begin
  select * into v_profile from public.profiles where id = p_user_id and deleted_at is null;
  if not found then return; end if;

  select * into v_pref from public.notification_preferences where user_id = p_user_id and event_type = p_type;
  if found then
    v_in_app := v_pref.in_app;
    v_email := v_pref.email;
  end if;

  if v_in_app then
    insert into public.notifications (user_id, type, title, body, href, data)
    values (p_user_id, p_type, p_title, p_body, p_href, p_data);
  end if;

  if p_email_template is not null and v_email then
    insert into public.outbox (topic, payload, idempotency_key)
    values (
      'email',
      jsonb_build_object(
        'template', p_email_template,
        'to', v_profile.email,
        'toName', v_profile.full_name,
        'recipientProfileId', p_user_id,
        'identity', 'noreply',
        'props', p_email_props || jsonb_build_object('firstName', split_part(coalesce(v_profile.full_name, ''), ' ', 1)),
        'eventType', p_type,
        'title', p_title,
        'href', p_href
      ),
      p_type || ':' || p_user_id || ':' || v_key
    )
    on conflict (idempotency_key) do nothing;
  end if;
end;
$$;
revoke execute on function public.enqueue_notification(uuid, text, text, text, text, jsonb, text, jsonb, text) from anon, authenticated, public;
grant execute on function public.enqueue_notification(uuid, text, text, text, text, jsonb, text, jsonb, text) to service_role;

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (enable + idempotent policies)
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'institutions', 'departments', 'skills', 'profiles', 'profile_skills',
    'allowed_email_domains', 'external_invites', 'roles', 'permissions',
    'role_permissions', 'user_roles', 'projects', 'project_members', 'events', 'event_registrations',
    'event_checkins', 'certificate_templates', 'certificates', 'certificate_verifications',
    'support_tickets', 'ticket_messages', 'notifications', 'notification_preferences',
    'outbox', 'audit_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Explicit schema & table grants so PostgREST never throws 42501 on fresh projects.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to authenticated, service_role;

grant select on
  public.institutions, public.departments, public.skills,
  public.roles, public.permissions, public.role_permissions,
  public.events, public.projects, public.public_profiles
to anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.profile_skills, public.user_roles,
  public.projects, public.project_members,
  public.events, public.event_registrations,
  public.certificate_templates, public.certificates, public.certificate_verifications,
  public.support_tickets, public.ticket_messages,
  public.notifications, public.notification_preferences
to authenticated;

drop policy if exists "read institutions" on public.institutions;
create policy "read institutions" on public.institutions for select to anon, authenticated using (true);
drop policy if exists "read departments" on public.departments;
create policy "read departments" on public.departments for select to anon, authenticated using (true);
drop policy if exists "read skills" on public.skills;
create policy "read skills" on public.skills for select to anon, authenticated using (true);
drop policy if exists "manage skills" on public.skills;
create policy "manage skills" on public.skills for all to authenticated
  using (authz.has_permission('taxonomy:write')) with check (authz.has_permission('taxonomy:write'));

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "staff read profiles" on public.profiles;
create policy "staff read profiles" on public.profiles for select to authenticated
  using (authz.has_permission('students:read', department_id));
drop policy if exists "campus reads visible profiles" on public.profiles;
create policy "campus reads visible profiles" on public.profiles for select to authenticated
  using (visibility in ('public', 'campus') and deleted_at is null and status = 'active');
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "read own skills" on public.profile_skills;
create policy "read own skills" on public.profile_skills for select to anon, authenticated using (true);
drop policy if exists "manage own skills" on public.profile_skills;
create policy "manage own skills" on public.profile_skills for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists "read own roles" on public.user_roles;
create policy "read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or authz.has_permission('roles:write') or authz.has_permission('students:read'));

drop policy if exists "read projects" on public.projects;
create policy "read projects" on public.projects for select to anon, authenticated
  using ((status in ('published', 'featured') and deleted_at is null) or owner_id = auth.uid()
         or exists (select 1 from public.project_members pm where pm.project_id = id and pm.profile_id = auth.uid()));
drop policy if exists "read own project_members" on public.project_members;
create policy "read own project_members" on public.project_members for select to authenticated
  using (profile_id = auth.uid() or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

drop policy if exists "read published events" on public.events;
create policy "read published events" on public.events for select to anon, authenticated
  using ((status = 'published' and deleted_at is null) or authz.has_permission('events:write'));
drop policy if exists "manage events" on public.events;
create policy "manage events" on public.events for all to authenticated
  using (authz.has_permission('events:write')) with check (authz.has_permission('events:write'));

drop policy if exists "read own registrations" on public.event_registrations;
create policy "read own registrations" on public.event_registrations for select to authenticated
  using (profile_id = auth.uid() or authz.has_permission('events:read'));
drop policy if exists "register self" on public.event_registrations;
create policy "register self" on public.event_registrations for insert to authenticated
  with check (profile_id = auth.uid());
drop policy if exists "cancel own registration" on public.event_registrations;
create policy "cancel own registration" on public.event_registrations for update to authenticated
  using (profile_id = auth.uid() or authz.has_permission('events:write'));

drop policy if exists "read own certificates" on public.certificates;
create policy "read own certificates" on public.certificates for select to authenticated
  using (recipient_id = auth.uid() or authz.has_permission('certificates:read'));
drop policy if exists "staff read certificate_templates" on public.certificate_templates;
create policy "staff read certificate_templates" on public.certificate_templates for select to authenticated
  using (authz.has_permission('certificates:read'));

drop policy if exists "read own notifications" on public.notifications;
create policy "read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "mark own notifications" on public.notifications;
create policy "mark own notifications" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "manage own preferences" on public.notification_preferences;
create policy "manage own preferences" on public.notification_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "read own tickets" on public.support_tickets;
create policy "read own tickets" on public.support_tickets for select to authenticated
  using (requester_id = auth.uid() or authz.has_permission('tickets:read'));
drop policy if exists "open ticket" on public.support_tickets;
create policy "open ticket" on public.support_tickets for insert to authenticated
  with check (requester_id = auth.uid() or authz.has_permission('tickets:write'));
drop policy if exists "staff update tickets" on public.support_tickets;
create policy "staff update tickets" on public.support_tickets for update to authenticated
  using (authz.has_permission('tickets:write')) with check (authz.has_permission('tickets:write'));

drop policy if exists "read ticket messages" on public.ticket_messages;
create policy "read ticket messages" on public.ticket_messages for select to authenticated
  using (authz.has_permission('tickets:read') or (not is_internal and exists (
    select 1 from public.support_tickets t where t.id = ticket_id and t.requester_id = auth.uid())));
drop policy if exists "write ticket messages" on public.ticket_messages;
create policy "write ticket messages" on public.ticket_messages for insert to authenticated
  with check (
    author_id = auth.uid()
    and (
      authz.has_permission('tickets:write')
      or (
        not is_internal
        and exists (
          select 1 from public.support_tickets t
          where t.id = ticket_id
            and t.requester_id = auth.uid()
            and t.status <> 'closed'
        )
      )
    )
  );

-- -----------------------------------------------------------------------------
-- 7. Core reference data (roles, permissions, SVCE, default cert template)
-- -----------------------------------------------------------------------------
insert into public.roles (key, name, description) values
  ('super_admin', 'Super admin', 'Full access including roles, API keys and impersonation'),
  ('admin', 'Admin', 'Runs the platform day to day'),
  ('principal', 'Principal', 'Institution-wide oversight and approvals'),
  ('hod', 'Head of Department', 'Reviews and approves projects in their department'),
  ('faculty_mentor', 'Faculty mentor', 'Mentors teams and reviews projects in their department'),
  ('reviewer', 'Reviewer', 'Scores projects against the rubric'),
  ('club_lead', 'Club lead (GDG/CSM)', 'Events, content, certificates and communications'),
  ('student', 'Student', 'Builds and submits projects'),
  ('partner', 'Partner', 'External partner with read-limited access')
on conflict (key) do nothing;

insert into public.permissions (key) values
  ('dashboard:read'), ('students:read'), ('students:write'), ('students:impersonate'),
  ('departments:read'), ('departments:write'), ('institutions:write'), ('mentors:write'),
  ('teams:read'), ('teams:write'), ('projects:read'), ('projects:review'), ('projects:approve'),
  ('projects:publish'), ('showcase:write'), ('taxonomy:write'), ('events:read'), ('events:write'),
  ('content:write'), ('certificates:read'), ('certificates:issue'), ('certificates:revoke'),
  ('badges:write'), ('email:read'), ('email:send'), ('email:broadcast'), ('email:templates'),
  ('email:settings'), ('crm:read'), ('crm:write'), ('tickets:read'), ('tickets:write'),
  ('media:write'), ('reports:read'), ('roles:write'), ('audit:read'), ('integrations:write'),
  ('api_keys:write'), ('feature_flags:write'), ('settings:write'), ('system:read')
on conflict (key) do nothing;

insert into public.role_permissions (role, permission)
select 'super_admin', key from public.permissions on conflict do nothing;

insert into public.role_permissions (role, permission)
select 'admin', key from public.permissions
where key not in ('students:impersonate', 'roles:write', 'api_keys:write')
on conflict do nothing;

insert into public.role_permissions (role, permission)
select r.role::public.app_role, p.permission
from (values
  ('club_lead', array['dashboard:read','students:read','departments:read','teams:read','projects:read','events:read','certificates:read','reports:read','events:write','content:write','certificates:issue','email:read','email:send','crm:read','crm:write','tickets:read','tickets:write'])
) as r(role, perms)
cross join lateral unnest(r.perms) as p(permission)
on conflict do nothing;

insert into public.institutions (id, name, short_name, city, website)
values ('00000000-0000-4000-8000-000000000001', 'Sri Venkateswara College of Engineering', 'SVCE', 'Sriperumbudur', 'https://www.svce.ac.in')
on conflict (short_name) do nothing;

insert into public.allowed_email_domains (domain, institution_id)
values ('svce.ac.in', '00000000-0000-4000-8000-000000000001')
on conflict (domain) do nothing;

insert into public.certificate_templates (id, name, width, height, fields, is_active)
values (
  '00000000-0000-4000-8000-0000000000c1',
  'BuildX default (A4 landscape)',
  842,
  595,
  '[
    {"key": "recipient_name", "x": 421, "y": 250, "fontSize": 34, "align": "center"},
    {"key": "title", "x": 421, "y": 310, "fontSize": 16, "align": "center"},
    {"key": "issued_on", "x": 120, "y": 500, "fontSize": 11, "align": "left"},
    {"key": "code", "x": 120, "y": 518, "fontSize": 9, "align": "left"}
  ]'::jsonb,
  true
)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 8. Realtime publication
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['notifications', 'support_tickets', 'ticket_messages']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
