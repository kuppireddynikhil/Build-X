-- RLS acceptance tests (pgTAP). Run with `pnpm db:test` after `pnpm db:reset`.
-- Pattern per actor: reset role → set JWT claims → set local role.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- ---------------------------------------------------------------- student01
reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:student01@svce.ac.in')::uuid, 'email', 'student01@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

-- project:1 is a solo DRAFT owned by student01 (see seed.sql)
select is((select count(*)::int from public.projects where id = md5('project:1')::uuid), 1, 'owner sees own draft');
select is((select count(*)::int from public.inbox_threads), 0, 'students cannot read the shared inbox');
select throws_ok(
  $$ update public.projects set status = 'approved' where id = md5('project:1')::uuid $$,
  '42501', null, 'direct status update is blocked');
-- project:3 is under_review; a student must not be able to approve it.
select throws_ok(
  $$ select public.transition_project_status(md5('project:3')::uuid, 'approved') $$,
  '42501', null, 'student cannot approve via RPC');

-- ---------------------------------------------------------------- student03
reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:student03@svce.ac.in')::uuid, 'email', 'student03@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

select is((select count(*)::int from public.projects where id = md5('project:1')::uuid), 0, 'another student cannot see a draft');
select ok((select count(*) from public.projects where status in ('published', 'featured')) > 0, 'students see published projects');

-- --------------------------------------------------------------------- anon
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select is((select count(*)::int from public.projects where status not in ('published', 'featured')), 0, 'anon sees only published projects');
select is((select count(*)::int from public.profiles), 0, 'anon cannot read the profiles table');
select ok((select count(*) from public.public_profiles) > 0, 'anon can read the public_profiles view');

-- ------------------------------------------------------------------ HOD CSE
reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:hod.cse@svce.ac.in')::uuid, 'email', 'hod.cse@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

select ok(
  (select count(*) from public.projects p join public.departments d on d.id = p.department_id
    where d.code = 'CSE' and p.status not in ('published', 'featured')) > 0,
  'HOD sees unpublished projects in own department');
select is(
  (select count(*)::int from public.projects p join public.departments d on d.id = p.department_id
    where d.code <> 'CSE' and p.status not in ('published', 'featured')),
  0, 'HOD cannot see unpublished projects outside own department');

-- -------------------------------------------------------------------- admin
reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:admin@svce.ac.in')::uuid, 'email', 'admin@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

select ok((select count(*) from public.inbox_threads) > 0, 'admin reads the shared inbox');

-- ---------------------------------------------------------------- guidance / tickets isolation
-- Seed a guidance ticket + internal note as admin, then verify student01/student03 isolation.
insert into public.support_tickets (id, subject, kind, category, status, requester_id, requester_email, source)
values (
  '00000000-0000-4000-8000-000000000901',
  'Architecture review help',
  'guidance',
  'Project Guidance',
  'open',
  md5('user:student01@svce.ac.in')::uuid,
  'student01@svce.ac.in',
  'portal'
);
insert into public.ticket_messages (ticket_id, author_id, body, is_internal)
values
  ('00000000-0000-4000-8000-000000000901', md5('user:student01@svce.ac.in')::uuid, 'Need help designing our API.', false),
  ('00000000-0000-4000-8000-000000000901', md5('user:admin@svce.ac.in')::uuid, 'Internal triage note: assign mentor', true);

reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:student01@svce.ac.in')::uuid, 'email', 'student01@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

select is((select count(*)::int from public.support_tickets where id = '00000000-0000-4000-8000-000000000901'), 1, 'requester sees own guidance ticket');
select is((select count(*)::int from public.ticket_messages where ticket_id = '00000000-0000-4000-8000-000000000901' and is_internal), 0, 'student cannot see internal staff notes');
select throws_ok(
  $$ insert into public.ticket_messages (ticket_id, author_id, body, is_internal) values ('00000000-0000-4000-8000-000000000901', md5('user:student01@svce.ac.in')::uuid, 'Spoof internal', true) $$,
  '42501', null, 'student cannot insert internal notes');
select throws_ok(
  $$ insert into public.ticket_messages (ticket_id, author_id, body, is_internal) values ('00000000-0000-4000-8000-000000000901', md5('user:admin@svce.ac.in')::uuid, 'Spoof staff', false) $$,
  '42501', null, 'student cannot impersonate staff in ticket messages');

-- Email immutability trigger on profiles
update public.profiles set email = 'hijack@svce.ac.in' where id = md5('user:student01@svce.ac.in')::uuid;
select is((select email from public.profiles where id = md5('user:student01@svce.ac.in')::uuid), 'student01@svce.ac.in', 'student cannot change college email');

reset role;
select set_config('request.jwt.claims', json_build_object('sub', md5('user:student03@svce.ac.in')::uuid, 'email', 'student03@svce.ac.in', 'role', 'authenticated')::text, true);
set local role authenticated;

select is((select count(*)::int from public.support_tickets where id = '00000000-0000-4000-8000-000000000901'), 0, 'another student cannot see someone else guidance ticket');

reset role;
select * from finish();
rollback;
