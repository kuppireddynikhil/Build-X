# Sample Supabase SQL for Portal Features

This folder contains **self-contained, idempotent** SQL scripts for the four dynamic student portal pages so they can be run on either a brand-new Supabase project or an existing BuildX database:

- **Edit Profile** (`/settings`)
- **My Certificates** (`/certificates`)
- **Events** (`/events` and `/events/[slug]`)
- **Guidance & Mentors** (`/mentors` + `/projects/new` navigation flow)

## Run Order (Supabase Dashboard SQL Editor)

1. Run [`01_portal_features_schema.sql`](./01_portal_features_schema.sql) first.
   - Creates all required enums, tables (`institutions`, `departments`, `skills`, `profiles`, `profile_skills`, `projects`, `events`, `event_registrations`, `certificate_templates`, `certificates`, `certificate_verifications`, `support_tickets`, `ticket_messages`, `notifications`, `outbox`, `audit_logs`, RBAC tables), triggers, RPCs (`set_my_profile_skills`, `mark_ticket_read`, `verify_certificate`, `get_my_access`), RLS policies, reference data, and Realtime publications.
   - Uses `IF NOT EXISTS` / `ON CONFLICT DO NOTHING` so it is safe on both empty and pre-migrated projects.
2. Run [`02_sample_data.sql`](./02_sample_data.sql) second.
   - Seeds departments, technical skills, fallback student/admin users (`student01@svce.ac.in` and `admin@svce.ac.in`), and populates sample profile data, published/past/draft events, valid/revoked certificates, and guidance tickets (including public replies and hidden internal staff notes) for existing student accounts.
