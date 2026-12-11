-- Clean standalone migration script for a dedicated HR Autopilot Supabase project.
-- Run once in the Supabase SQL Editor, then configure Vercel env vars:
--   SUPABASE_URL, SUPABASE_API_KEY, HR_SERVER_DB_SECRET

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS hr_internal;
REVOKE ALL ON SCHEMA hr_internal FROM PUBLIC;
GRANT USAGE ON SCHEMA hr_internal TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS hr_internal.app_config (
  key text PRIMARY KEY,
  secret_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE hr_internal.app_config FROM PUBLIC, anon, authenticated;
ALTER TABLE hr_internal.app_config ENABLE ROW LEVEL SECURITY;

-- Replace <SHA256_OF_YOUR_HR_SERVER_DB_SECRET> with the lowercase hex SHA-256 of HR_SERVER_DB_SECRET:
-- INSERT INTO hr_internal.app_config (key, secret_hash)
-- VALUES ('server_secret', '<SHA256_OF_YOUR_HR_SERVER_DB_SECRET>')
-- ON CONFLICT (key) DO UPDATE SET secret_hash = EXCLUDED.secret_hash, updated_at = now();

CREATE OR REPLACE FUNCTION hr_internal.verify_server_secret()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  provided text;
  expected_hash text;
BEGIN
  provided := coalesce(current_setting('request.headers', true)::jsonb ->> 'x-hr-server-secret', '');
  IF provided = '' THEN
    RETURN false;
  END IF;
  SELECT secret_hash INTO expected_hash
  FROM hr_internal.app_config
  WHERE key = 'server_secret'
  LIMIT 1;
  IF expected_hash IS NULL THEN
    RETURN false;
  END IF;
  RETURN encode(extensions.digest(convert_to(provided, 'UTF8'), 'sha256'), 'hex') = expected_hash;
END;
$$;

REVOKE ALL ON FUNCTION hr_internal.verify_server_secret() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION hr_internal.verify_server_secret() TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.hr_autopilot_workspaces (
  id text PRIMARY KEY,
  version int NOT NULL DEFAULT 1,
  locale text NOT NULL DEFAULT 'en',
  policy jsonb NOT NULL,
  metrics jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hr_autopilot_employees (
  workspace_id text NOT NULL REFERENCES public.hr_autopilot_workspaces(id) ON DELETE CASCADE,
  id text NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL,
  department text NOT NULL,
  monthly_salary_eur numeric(10, 2) NOT NULL,
  start_date text NOT NULL,
  status text NOT NULL,
  contract_type text NOT NULL,
  annual_leave_total int NOT NULL,
  annual_leave_remaining int NOT NULL,
  annual_leave_used_ytd int NOT NULL DEFAULT 0,
  manager_name text,
  tools jsonb NOT NULL DEFAULT '[]'::jsonb,
  hardware jsonb NOT NULL DEFAULT '[]'::jsonb,
  skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  probation_end_date text,
  probation_milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  offboarded_at text,
  termination_reason text,
  last_working_day text,
  liquidation_summary jsonb,
  sort_order int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE IF NOT EXISTS public.hr_autopilot_leave_requests (
  workspace_id text NOT NULL REFERENCES public.hr_autopilot_workspaces(id) ON DELETE CASCADE,
  id text NOT NULL,
  employee_id text NOT NULL,
  employee_name text NOT NULL,
  department text NOT NULL,
  leave_type text NOT NULL,
  start_date text NOT NULL,
  end_date text NOT NULL,
  business_days int NOT NULL,
  reason text NOT NULL,
  submitted_via text NOT NULL,
  status text NOT NULL,
  verdict text NOT NULL,
  balance_before int NOT NULL,
  balance_after int NOT NULL,
  overlap_count int NOT NULL DEFAULT 0,
  overlapping_employee_names jsonb NOT NULL DEFAULT '[]'::jsonb,
  coverage_percent int NOT NULL DEFAULT 100,
  suggested_dates jsonb NOT NULL DEFAULT '[]'::jsonb,
  decided_by text,
  decided_at text,
  decision_note text,
  created_at text NOT NULL,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE IF NOT EXISTS public.hr_autopilot_audit_log (
  workspace_id text NOT NULL REFERENCES public.hr_autopilot_workspaces(id) ON DELETE CASCADE,
  id text NOT NULL,
  timestamp text NOT NULL,
  actor text NOT NULL,
  actor_name text NOT NULL,
  workflow text NOT NULL,
  summary_en text NOT NULL,
  summary_ro text NOT NULL,
  minutes_saved int NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE IF NOT EXISTS public.hr_autopilot_outbox (
  workspace_id text NOT NULL REFERENCES public.hr_autopilot_workspaces(id) ON DELETE CASCADE,
  id text NOT NULL,
  timestamp text NOT NULL,
  channel text NOT NULL,
  recipient text NOT NULL,
  subject text NOT NULL,
  subject_ro text,
  body_preview text NOT NULL,
  body_preview_ro text,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery_status text NOT NULL,
  workflow text NOT NULL,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE IF NOT EXISTS public.hr_autopilot_rate_limits (
  key text PRIMARY KEY,
  window_hits bigint[] NOT NULL DEFAULT '{}'::bigint[],
  day_key text NOT NULL,
  day_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.hr_autopilot_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_autopilot_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_autopilot_leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_autopilot_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_autopilot_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_autopilot_rate_limits ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_workspaces TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_employees TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_leave_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_audit_log TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_outbox TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_autopilot_rate_limits TO anon, authenticated, service_role;

CREATE POLICY hr_workspaces_server_only ON public.hr_autopilot_workspaces
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());

CREATE POLICY hr_employees_server_only ON public.hr_autopilot_employees
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());

CREATE POLICY hr_leave_server_only ON public.hr_autopilot_leave_requests
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());

CREATE POLICY hr_audit_server_only ON public.hr_autopilot_audit_log
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());

CREATE POLICY hr_outbox_server_only ON public.hr_autopilot_outbox
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());

CREATE POLICY hr_rate_limits_server_only ON public.hr_autopilot_rate_limits
  FOR ALL TO anon, authenticated
  USING (hr_internal.verify_server_secret())
  WITH CHECK (hr_internal.verify_server_secret());
