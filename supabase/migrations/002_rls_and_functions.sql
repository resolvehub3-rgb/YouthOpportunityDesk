-- Youth Opportunity Desk: Row Level Security, Triggers, Automatic Expiration & Realtime

-- Helper function: check whether the authenticated user is an active admin or editor
CREATE OR REPLACE FUNCTION public.is_authorized_editor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'editor')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Trigger: maintain updated_at timestamp automatically
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_opportunities_updated_at ON public.opportunities;
CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatic expiration function: transitions overdue published listings to 'expired'
-- without deleting historical records.
CREATE OR REPLACE FUNCTION public.expire_overdue_opportunities()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  WITH expired_rows AS (
    UPDATE public.opportunities
    SET status = 'expired',
        updated_at = now()
    WHERE status = 'published'
      AND archived_at IS NULL
      AND application_deadline <= now()
    RETURNING id, title
  ),
  inserted_logs AS (
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, description)
    SELECT NULL, 'AUTO_EXPIRE', 'opportunity', id, 'Automatically marked expired after application deadline passed: ' || title
    FROM expired_rows
  )
  SELECT count(*) INTO updated_count FROM expired_rows;

  RETURN COALESCE(updated_count, 0);
END;
$$;

-- Public-safe RPC for /saved bookmark page:
-- Returns current status of bookmarked IDs (only non-draft, non-unpublished records)
-- so saved expired or archived opportunities clearly indicate their current status.
CREATE OR REPLACE FUNCTION public.get_saved_opportunities_status(opp_ids UUID[])
RETURNS TABLE (
  id UUID,
  title TEXT,
  slug TEXT,
  organization_name TEXT,
  category_id UUID,
  opportunity_type TEXT,
  location TEXT,
  delivery_mode TEXT,
  application_deadline TIMESTAMPTZ,
  application_url TEXT,
  verification_status TEXT,
  last_checked_at TIMESTAMPTZ,
  status TEXT,
  is_demo BOOLEAN,
  archived_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.id,
    o.title,
    o.slug,
    o.organization_name,
    o.category_id,
    o.opportunity_type,
    o.location,
    o.delivery_mode,
    o.application_deadline,
    o.application_url,
    o.verification_status,
    o.last_checked_at,
    CASE
      WHEN o.archived_at IS NOT NULL OR o.status = 'archived' THEN 'archived'
      WHEN o.status = 'published' AND o.application_deadline <= now() THEN 'expired'
      ELSE o.status
    END AS status,
    o.is_demo,
    o.archived_at
  FROM public.opportunities o
  WHERE o.id = ANY(opp_ids)
    AND o.status IN ('published', 'expired', 'archived');
$$;

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Authenticated users can read own profile" ON public.profiles;
CREATE POLICY "Authenticated users can read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;
CREATE POLICY "Admins can update profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CATEGORIES POLICIES
DROP POLICY IF EXISTS "Public can read active categories" ON public.categories;
CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_authorized_editor());

DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- OPPORTUNITIES POLICIES
-- Public users can ONLY read active, published, non-archived, non-expired opportunities
DROP POLICY IF EXISTS "Public can read active published opportunities" ON public.opportunities;
CREATE POLICY "Public can read active published opportunities"
  ON public.opportunities FOR SELECT
  TO anon
  USING (
    status = 'published'
    AND archived_at IS NULL
    AND application_deadline > now()
  );

-- Authenticated non-editor users get the same public restriction; editors/admins can read all rows
DROP POLICY IF EXISTS "Authenticated select opportunities" ON public.opportunities;
CREATE POLICY "Authenticated select opportunities"
  ON public.opportunities FOR SELECT
  TO authenticated
  USING (
    public.is_authorized_editor()
    OR (
      status = 'published'
      AND archived_at IS NULL
      AND application_deadline > now()
    )
  );

DROP POLICY IF EXISTS "Editors and admins can create opportunities" ON public.opportunities;
CREATE POLICY "Editors and admins can create opportunities"
  ON public.opportunities FOR INSERT
  TO authenticated
  WITH CHECK (public.is_authorized_editor());

DROP POLICY IF EXISTS "Editors and admins can update opportunities" ON public.opportunities;
CREATE POLICY "Editors and admins can update opportunities"
  ON public.opportunities FOR UPDATE
  TO authenticated
  USING (public.is_authorized_editor())
  WITH CHECK (public.is_authorized_editor());

-- Only admins may delete if ever required (archiving is standard)
DROP POLICY IF EXISTS "Admins can delete opportunities" ON public.opportunities;
CREATE POLICY "Admins can delete opportunities"
  ON public.opportunities FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- VERIFICATION LOGS POLICIES
DROP POLICY IF EXISTS "Editors can read verification logs" ON public.opportunity_verification_logs;
CREATE POLICY "Editors can read verification logs"
  ON public.opportunity_verification_logs FOR SELECT
  TO authenticated
  USING (public.is_authorized_editor());

DROP POLICY IF EXISTS "Editors can insert verification logs" ON public.opportunity_verification_logs;
CREATE POLICY "Editors can insert verification logs"
  ON public.opportunity_verification_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_authorized_editor() AND editor_id = auth.uid());

-- AUDIT LOGS POLICIES
DROP POLICY IF EXISTS "Editors can read audit logs" ON public.audit_logs;
CREATE POLICY "Editors can read audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_authorized_editor());

DROP POLICY IF EXISTS "Editors can insert audit logs" ON public.audit_logs;
CREATE POLICY "Editors can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_authorized_editor() AND (actor_id IS NULL OR actor_id = auth.uid()));

-- Grant RPC execution permissions
GRANT EXECUTE ON FUNCTION public.get_saved_opportunities_status(UUID[]) TO anon, authenticated;

-- Enable Supabase Realtime for opportunities and categories
ALTER PUBLICATION supabase_realtime ADD TABLE public.opportunities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
