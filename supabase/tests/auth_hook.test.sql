-- Before User Created hook: college domain enforcement (pgTAP).
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select is(public.hook_before_user_created('{"user": {"email": "new.student@svce.ac.in"}}'::jsonb), '{}'::jsonb,
  'college domain is allowed');
select is(public.hook_before_user_created('{"user": {"email": "x@cse.svce.ac.in"}}'::jsonb), '{}'::jsonb,
  'college subdomain is allowed');
select is((public.hook_before_user_created('{"user": {"email": "someone@gmail.com"}}'::jsonb) -> 'error' ->> 'http_code')::int, 403,
  'external domain is rejected');
select is((public.hook_before_user_created('{"user": {"email": "a@evilsvce.ac.in"}}'::jsonb) -> 'error' ->> 'http_code')::int, 403,
  'look-alike domain is rejected');

insert into public.external_invites (email, role) values ('judge@example.org', 'partner');
select is(public.hook_before_user_created('{"user": {"email": "judge@example.org"}}'::jsonb), '{}'::jsonb,
  'invited external email is allowed');

select * from finish();
rollback;
