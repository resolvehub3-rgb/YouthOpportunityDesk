# Supabase Setup Guide — Youth Opportunity Desk

## 1. Environment Variables

Configure the following environment variables in your deployment environment (e.g., AI Studio Secrets, Vercel Environment Variables, or `.env` for local runs):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
GEMINI_API_KEY=your-server-side-gemini-api-key
APP_URL=http://localhost:3000
```

Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_` client variable.

## 2. Database Migrations

Run the SQL migrations in order in the Supabase SQL Editor (or via `supabase db push`):

1. `supabase/migrations/001_initial_schema.sql` — creates `profiles`, `categories`, `opportunities`, `opportunity_verification_logs`, and `audit_logs`, plus indexes and the 10 initial categories.
2. `supabase/migrations/002_rls_and_functions.sql` — enables Row Level Security (RLS), configures role-based editor/admin access, enables Supabase Realtime, and creates `expire_overdue_opportunities()` and `get_saved_opportunities_status(uuid[])`.

## 3. Creating Your First Editor or Admin Account

1. In Supabase Dashboard -> **Authentication -> Users**, create or invite an authorized editor/admin user (or sign up via Supabase Auth).
2. Copy the user's UUID from `auth.users` and insert a matching row in `public.profiles`:

```sql
INSERT INTO public.profiles (id, full_name, email, role)
VALUES (
  'YOUR-AUTH-USER-UUID',
  'Editor Full Name',
  'editor@example.org',
  'admin'
);
```

Only users present in `public.profiles` with `role` set to `'admin'` or `'editor'` can sign into `/admin/dashboard` and publish, verify, edit, or archive listings.

## 4. Automatic Expiration

- All public queries and RLS policies immediately exclude any listing whose `application_deadline <= now()`, `status != 'published'`, or `archived_at IS NOT NULL`.
- To also transition overdue database rows to `status = 'expired'` on a schedule, deploy `supabase/functions/expire-opportunities/index.ts` or schedule `SELECT public.expire_overdue_opportunities();` via `pg_cron`. Editors can also trigger an immediate expiration sweep directly from `/admin/dashboard` or `/admin/archived`.
