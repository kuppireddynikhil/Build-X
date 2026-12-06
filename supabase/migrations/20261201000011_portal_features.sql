-- =============================================================================
-- 0011 · Portal features: profile portfolio URL + atomic skills, event registration URL,
--        guidance support tickets metadata, ticket activity sync, and Realtime.
-- =============================================================================

-- ---------------------------------------------------------------- profiles --
alter table public.profiles
  add column if not exists portfolio_url text;

alter table public.profiles
  drop constraint if exists profiles_portfolio_url_scheme;
alter table public.profiles
  add constraint profiles_portfolio_url_scheme
  check (portfolio_url is null or portfolio_url ~* '^https?://');

create or replace view public.public_profiles
with (security_invoker = false) as
  select id, handle, full_name, avatar_url, bio, department_id, graduation_year,
         github_url, linkedin_url, portfolio_url, open_to_collab
  from public.profiles
  where visibility = 'public' and deleted_at is null and status = 'active' and handle is not null;

grant select on public.public_profiles to anon, authenticated;

-- Atomic skill replacement for the authenticated user (prevents partial updates).
create or replace function public.set_my_profile_skills(p_skill_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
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

-- ------------------------------------------------------------------ events --
alter table public.events
  add column if not exists registration_url text;

alter table public.events
  drop constraint if exists events_registration_url_scheme;
alter table public.events
  add constraint events_registration_url_scheme
  check (registration_url is null or registration_url ~* '^https?://');

-- --------------------------------------------------------- guidance/tickets --
alter table public.support_tickets
  add column if not exists kind text not null default 'support' check (kind in ('support', 'guidance')),
  add column if not exists category text,
  add column if not exists last_message_at timestamptz not null default now(),
  add column if not exists requester_last_read_at timestamptz not null default now();

update public.support_tickets t
   set last_message_at = coalesce(
     (select max(m.created_at) from public.ticket_messages m where m.ticket_id = t.id and not m.is_internal),
     t.updated_at,
     t.created_at
   );

create index if not exists support_tickets_requester_kind_idx
  on public.support_tickets (requester_id, kind, last_message_at desc);

create or replace function public.sync_ticket_last_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
returns void
language plpgsql
security definer
set search_path = ''
as $$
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

-- Prevent students from replying to closed tickets at the RLS layer too.
drop policy if exists "write ticket messages" on public.ticket_messages;
create policy "write ticket messages" on public.ticket_messages
  for insert to authenticated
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

-- Enable Supabase Realtime for guidance/support ticket threads.
alter publication supabase_realtime add table public.support_tickets;
alter publication supabase_realtime add table public.ticket_messages;
