-- =============================================================================
-- BuildX Student Portal — Sample Data Seed for Testing the 4 Portal Pages
--
-- Run 01_portal_features_schema.sql FIRST, then run this script in Supabase SQL Editor.
-- Safe to re-run (idempotent).
--
-- What this seeds:
--   - Departments & predefined technical skills
--   - A fallback sample student (student01@svce.ac.in) and staff user (admin@svce.ac.in)
--     if your project has no profiles yet
--   - Sample profile details & skills for existing student profiles (so whoever you sign in as
--     immediately sees populated data across Edit Profile, Certificates, Events, and Guidance)
--   - Published upcoming events (internal + external registration), a past event, and a hidden draft
--   - Valid & revoked sample certificates
--   - Guidance tickets across Open/Pending/Closed states + public replies & hidden internal staff notes
-- =============================================================================

-- 1. Departments
insert into public.departments (id, institution_id, name, code) values
  (md5('dept:CSE')::uuid, '00000000-0000-4000-8000-000000000001', 'Computer Science and Engineering', 'CSE'),
  (md5('dept:IT')::uuid, '00000000-0000-4000-8000-000000000001', 'Information Technology', 'IT'),
  (md5('dept:ECE')::uuid, '00000000-0000-4000-8000-000000000001', 'Electronics and Communication Engineering', 'ECE'),
  (md5('dept:AIDS')::uuid, '00000000-0000-4000-8000-000000000001', 'Artificial Intelligence and Data Science', 'AIDS')
on conflict (institution_id, code) do nothing;

-- 2. Predefined technical skills catalog (for Edit Profile multi-select)
insert into public.skills (name, slug)
select v.name, v.slug
from (values
  ('React', 'react'),
  ('Next.js', 'next-js'),
  ('TypeScript', 'typescript'),
  ('Python', 'python'),
  ('Flutter', 'flutter'),
  ('Machine Learning', 'machine-learning'),
  ('Supabase', 'supabase'),
  ('PostgreSQL', 'postgresql'),
  ('Tailwind CSS', 'tailwind-css'),
  ('Cloudflare Workers', 'cloudflare-workers'),
  ('IoT', 'iot'),
  ('UI/UX Design', 'ui-ux-design'),
  ('Docker', 'docker'),
  ('Node.js', 'node-js')
) as v(name, slug)
on conflict (slug) do nothing;

-- 3. Seed sample users, events, certificates, and guidance threads
do $$
declare
  v_student_id uuid := md5('user:student01@svce.ac.in')::uuid;
  v_staff_id uuid := md5('user:admin@svce.ac.in')::uuid;
  v_template_id uuid := '00000000-0000-4000-8000-0000000000c1';
  v_target_student record;
begin
  -- Ensure sample student01@svce.ac.in and admin@svce.ac.in exist in auth.users
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    (
      '00000000-0000-0000-0000-000000000000', v_student_id, 'authenticated', 'authenticated',
      'student01@svce.ac.in', extensions.crypt('BuildX@local-2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"full_name":"Arjun Kumar"}', now(), now(),
      '', '', '', ''
    ),
    (
      '00000000-0000-0000-0000-000000000000', v_staff_id, 'authenticated', 'authenticated',
      'admin@svce.ac.in', extensions.crypt('BuildX@local-2026', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{"full_name":"Divya Krishnan"}', now(), now(),
      '', '', '', ''
    )
  on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
    (gen_random_uuid(), v_student_id, v_student_id::text, jsonb_build_object('sub', v_student_id::text, 'email', 'student01@svce.ac.in', 'email_verified', true), 'email', now(), now(), now()),
    (gen_random_uuid(), v_staff_id, v_staff_id::text, jsonb_build_object('sub', v_staff_id::text, 'email', 'admin@svce.ac.in', 'email_verified', true), 'email', now(), now(), now())
  on conflict do nothing;

  -- Backfill profiles for any pre-existing auth.users created before triggers were attached
  insert into public.profiles (id, email, full_name)
  select u.id, lower(u.email), coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
  from auth.users u
  where u.email is not null
  on conflict (id) do nothing;

  -- Ensure admin@svce.ac.in has admin role
  delete from public.user_roles where user_id = v_staff_id and role = 'student';
  insert into public.user_roles (user_id, role) values (v_staff_id, 'admin') on conflict do nothing;
  update public.profiles set onboarded_at = coalesce(onboarded_at, now()), consent_at = coalesce(consent_at, now()) where id = v_staff_id;

  -- Published upcoming events, past event, and hidden draft event
  insert into public.events (
    id, slug, title, type, summary, description_html, starts_at, ends_at,
    venue, is_online, capacity, registration_opens_at, registration_closes_at,
    registration_url, status, created_by
  ) values
    (
      '00000000-0000-4000-8000-00000000e101',
      'sample-ai-agents-workshop',
      'Building Production AI Agents Workshop',
      'workshop',
      'Hands-on session covering structured tool calling, retrieval, and evaluation pipelines.',
      '<p>Bring your laptop for a 3-hour guided workshop with GDG on Campus SVCE mentors.</p><p>You will build and deploy an interactive agent backed by Supabase.</p>',
      now() + interval '5 days',
      now() + interval '5 days 3 hours',
      'CSE Seminar Hall, Block 2',
      false,
      120,
      now() - interval '2 days',
      now() + interval '4 days',
      null,
      'published',
      v_staff_id
    ),
    (
      '00000000-0000-4000-8000-00000000e102',
      'sample-spring-hackathon-2027',
      'BuildX Spring Innovation Hackathon',
      'hackathon',
      '24-hour campus hackathon focused on campus sustainability, accessibility, and developer tools.',
      '<p>Form a team of 2 to 4 students and ship a working prototype in 24 hours.</p>',
      now() + interval '18 days',
      now() + interval '19 days',
      'SVCE Main Auditorium',
      false,
      250,
      now() - interval '1 day',
      now() + interval '16 days',
      'https://gdg.community.dev',
      'published',
      v_staff_id
    ),
    (
      '00000000-0000-4000-8000-00000000e103',
      'sample-online-demo-prep',
      'Demo Day Pitch & Storytelling Clinic',
      'talk',
      'Learn how to structure a crisp 4-minute product demo for industry judges and alumni.',
      '<p>Online interactive clinic covering storytelling, live demo fallbacks, and Q&A prep.</p>',
      now() + interval '25 days',
      now() + interval '25 days 90 minutes',
      null,
      true,
      300,
      now(),
      now() + interval '24 days',
      null,
      'published',
      v_staff_id
    ),
    (
      '00000000-0000-4000-8000-00000000e104',
      'sample-past-orientation',
      'BuildX Season Kickoff & Maker Orientation',
      'meetup',
      'Welcome session introducing the BuildX portal, review rubric, and mentorship tracks.',
      '<p>Completed kickoff event from earlier in the semester.</p>',
      now() - interval '14 days',
      now() - interval '14 days' + interval '2 hours',
      'Innovation Lab',
      false,
      150,
      now() - interval '25 days',
      now() - interval '15 days',
      null,
      'published',
      v_staff_id
    ),
    (
      '00000000-0000-4000-8000-00000000e105',
      'sample-hidden-draft-event',
      'Unpublished Internal Planning Event',
      'other',
      'Draft event that must stay hidden from the student portal.',
      '<p>Draft only.</p>',
      now() + interval '12 days',
      now() + interval '12 days 2 hours',
      'Conference Room',
      false,
      30,
      null,
      null,
      null,
      'draft',
      v_staff_id
    )
  on conflict (id) do nothing;

  -- Seed sample profile data, certificates, event registrations & guidance tickets for student01
  -- AND for any existing student profile already signed into the project (up to 5).
  for v_target_student in
    select p.id, p.email, coalesce(p.full_name, 'Arjun Kumar') as display_name
    from public.profiles p
    where p.id <> v_staff_id and p.deleted_at is null
    order by p.created_at asc
    limit 5
  loop
    update public.profiles
       set full_name = coalesce(full_name, 'Arjun Kumar'),
           roll_number = coalesce(roll_number, '2023CSE001'),
           handle = coalesce(handle, 'maker-' || substr(md5(v_target_student.id::text), 1, 6)),
           department_id = coalesce(department_id, md5('dept:CSE')::uuid),
           graduation_year = coalesce(graduation_year, 2027),
           bio = coalesce(bio, 'Full-stack builder at SVCE exploring Next.js, Supabase, and AI tooling.'),
           github_url = coalesce(github_url, 'https://github.com/buildx-svce'),
           linkedin_url = coalesce(linkedin_url, 'https://www.linkedin.com/in/buildx-svce'),
           portfolio_url = coalesce(portfolio_url, 'https://buildxsvce.me'),
           onboarded_at = coalesce(onboarded_at, now()),
           consent_at = coalesce(consent_at, now())
     where id = v_target_student.id;

    insert into public.profile_skills (profile_id, skill_id)
    select v_target_student.id, s.id
    from public.skills s
    where s.slug in ('react', 'next-js', 'typescript', 'supabase')
    on conflict (profile_id, skill_id) do nothing;

    insert into public.event_registrations (event_id, profile_id, status)
    values ('00000000-0000-4000-8000-00000000e104', v_target_student.id, 'attended')
    on conflict (event_id, profile_id) do nothing;

    insert into public.certificates (
      id, code, template_id, recipient_id, recipient_name, title,
      event_id, hash, status, issued_by, issued_at
    ) values
      (
        md5('cert1:' || v_target_student.id::text)::uuid,
        'BX-2026-' || upper(substr(md5('c1:' || v_target_student.id::text), 1, 6)),
        v_template_id,
        v_target_student.id,
        v_target_student.display_name,
        'Winner — BuildX Campus Innovation Challenge',
        '00000000-0000-4000-8000-00000000e104',
        encode(extensions.digest('c1|' || v_target_student.id::text, 'sha256'), 'hex'),
        'valid',
        v_staff_id,
        now() - interval '10 days'
      ),
      (
        md5('cert2:' || v_target_student.id::text)::uuid,
        'BX-2026-' || upper(substr(md5('c2:' || v_target_student.id::text), 1, 6)),
        v_template_id,
        v_target_student.id,
        v_target_student.display_name,
        'Completion — Cloud & Next.js Bootcamp',
        null,
        encode(extensions.digest('c2|' || v_target_student.id::text, 'sha256'), 'hex'),
        'valid',
        v_staff_id,
        now() - interval '3 days'
      ),
      (
        md5('cert3:' || v_target_student.id::text)::uuid,
        'BX-2026-' || upper(substr(md5('c3:' || v_target_student.id::text), 1, 6)),
        v_template_id,
        v_target_student.id,
        v_target_student.display_name,
        'Revoked Sample Certificate (Hidden from Valid Gallery)',
        null,
        encode(extensions.digest('c3|' || v_target_student.id::text, 'sha256'), 'hex'),
        'revoked',
        v_staff_id,
        now() - interval '20 days'
      )
    on conflict (id) do nothing;

    insert into public.support_tickets (
      id, subject, kind, category, status, priority, source,
      requester_id, requester_email, assignee_id, last_message_at, requester_last_read_at
    ) values
      (
        md5('ticket1:' || v_target_student.id::text)::uuid,
        'Reviewing database schema for CampusConnect',
        'guidance',
        'Project Guidance',
        'pending',
        'normal',
        'portal',
        v_target_student.id,
        v_target_student.email,
        v_staff_id,
        now() - interval '2 hours',
        now() - interval '1 day'
      ),
      (
        md5('ticket2:' || v_target_student.id::text)::uuid,
        'Help configuring Cloudflare R2 CORS for project uploads',
        'guidance',
        'Technical Assistance',
        'open',
        'normal',
        'portal',
        v_target_student.id,
        v_target_student.email,
        null,
        now() - interval '5 hours',
        now() - interval '5 hours'
      ),
      (
        md5('ticket3:' || v_target_student.id::text)::uuid,
        'Demo Day pitch deck feedback',
        'guidance',
        'Career Guidance',
        'closed',
        'normal',
        'portal',
        v_target_student.id,
        v_target_student.email,
        v_staff_id,
        now() - interval '4 days',
        now() - interval '3 days'
      )
    on conflict (id) do nothing;

    insert into public.ticket_messages (id, ticket_id, author_id, body, is_internal, created_at)
    values
      (
        md5('msg1:' || v_target_student.id::text)::uuid,
        md5('ticket1:' || v_target_student.id::text)::uuid,
        v_target_student.id,
        'Hi team, could a mentor review our Postgres RLS policies before we submit CampusConnect?',
        false,
        now() - interval '1 day'
      ),
      (
        md5('msg2:' || v_target_student.id::text)::uuid,
        md5('ticket1:' || v_target_student.id::text)::uuid,
        v_staff_id,
        'Internal note: verify department scoping before reply.',
        true,
        now() - interval '12 hours'
      ),
      (
        md5('msg3:' || v_target_student.id::text)::uuid,
        md5('ticket1:' || v_target_student.id::text)::uuid,
        v_staff_id,
        'Your RLS structure looks solid! Make sure to add an index on owner_id and test with two separate student accounts.',
        false,
        now() - interval '2 hours'
      ),
      (
        md5('msg4:' || v_target_student.id::text)::uuid,
        md5('ticket2:' || v_target_student.id::text)::uuid,
        v_target_student.id,
        'Presigned uploads work in curl, but browser PUT fails with a CORS preflight error.',
        false,
        now() - interval '5 hours'
      ),
      (
        md5('msg5:' || v_target_student.id::text)::uuid,
        md5('ticket3:' || v_target_student.id::text)::uuid,
        v_target_student.id,
        'Can we review our 4-minute Demo Day slide flow?',
        false,
        now() - interval '5 days'
      ),
      (
        md5('msg6:' || v_target_student.id::text)::uuid,
        md5('ticket3:' || v_target_student.id::text)::uuid,
        v_staff_id,
        'Reviewed during office hours — great flow and clear problem statement. Closing this thread.',
        false,
        now() - interval '4 days'
      )
    on conflict (id) do nothing;
  end loop;
end;
$$;
