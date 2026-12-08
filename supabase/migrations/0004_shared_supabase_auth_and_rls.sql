-- ============================================================================
-- THRiLLZ Creative Studio (studio.thrillz.org)
-- Migration 0004: Shared Supabase Auth Integration & Complete Least-Privilege RLS
--
-- Strictly ADDITIVE for studio_* tables.
-- NEVER alters, drops, or modifies existing thrillz.org tables, auth triggers,
-- or non-studio_* RLS policies on the shared Supabase project.
-- ============================================================================

-- 1. Link studio_profiles to Supabase auth.users(id) safely
ALTER TABLE studio_profiles
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS auth_linked_at TIMESTAMPTZ;

-- Backfill auth_user_id ONLY where studio_profiles.id already exists in auth.users
UPDATE studio_profiles sp
SET
  auth_user_id = au.id,
  thrillz_user_id = COALESCE(sp.thrillz_user_id, au.id),
  email_verified_at = COALESCE(sp.email_verified_at, au.email_confirmed_at),
  auth_linked_at = COALESCE(sp.auth_linked_at, NOW())
FROM auth.users au
WHERE sp.auth_user_id IS NULL
  AND sp.id = au.id;

CREATE INDEX IF NOT EXISTS idx_studio_profiles_auth_user_id
  ON studio_profiles(auth_user_id)
  WHERE auth_user_id IS NOT NULL;

-- 2. Identity & RBAC helper functions (resolved from Supabase auth.uid())
CREATE OR REPLACE FUNCTION studio_current_profile_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT id
  FROM public.studio_profiles
  WHERE auth_user_id = auth.uid() OR id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION studio_profile_is_active()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.studio_profiles
    WHERE id = public.studio_current_profile_id()
      AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION studio_has_role(target_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
DECLARE
  profile_id UUID;
BEGIN
  profile_id := public.studio_current_profile_id();
  IF profile_id IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.studio_profiles sp
    JOIN public.studio_user_roles ur ON ur.user_id = sp.id
    WHERE sp.id = profile_id
      AND sp.status = 'active'
      AND ur.role = ANY(target_roles)
  );
END;
$$;

-- 3. Column-level security triggers against direct PostgREST privilege escalation
CREATE OR REPLACE FUNCTION studio_guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.studio_has_role(ARRAY['studio_admin', 'super_admin']) THEN
    NEW.id := OLD.id;
    NEW.auth_user_id := OLD.auth_user_id;
    NEW.thrillz_user_id := OLD.thrillz_user_id;
    NEW.status := OLD.status;
    NEW.email_verified_at := OLD.email_verified_at;
    NEW.auth_linked_at := OLD.auth_linked_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_studio_guard_profile_columns ON studio_profiles;
CREATE TRIGGER trg_studio_guard_profile_columns
  BEFORE UPDATE ON studio_profiles
  FOR EACH ROW
  EXECUTE FUNCTION studio_guard_profile_sensitive_columns();

CREATE OR REPLACE FUNCTION studio_guard_talent_approval_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT public.studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']) THEN
    NEW.user_id := OLD.user_id;
    NEW.verified := OLD.verified;
    NEW.representation_status := OLD.representation_status;
    NEW.featured := OLD.featured;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_studio_guard_talent_columns ON studio_talents;
CREATE TRIGGER trg_studio_guard_talent_columns
  BEFORE UPDATE ON studio_talents
  FOR EACH ROW
  EXECUTE FUNCTION studio_guard_talent_approval_columns();

-- 4. Safe Studio onboarding & verified-email linking RPC
--    Never grants privileged roles; preserves existing roles when linking safely.
CREATE OR REPLACE FUNCTION studio_onboard_authenticated_user(
  p_account_type TEXT DEFAULT 'client',
  p_full_name TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_city TEXT DEFAULT 'Asaba',
  p_state TEXT DEFAULT 'Delta State',
  p_country TEXT DEFAULT 'Nigeria',
  p_talent_category TEXT DEFAULT 'Creative Professional'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_confirmed_at TIMESTAMPTZ;
  v_existing_id UUID;
  v_existing_auth UUID;
  v_safe_role TEXT;
  v_slug_base TEXT;
  v_slug TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT email, COALESCE(email_confirmed_at, confirmed_at)
  INTO v_email, v_confirmed_at
  FROM auth.users
  WHERE id = v_uid;

  IF v_email IS NULL THEN
    RAISE EXCEPTION 'Authenticated Supabase user has no email';
  END IF;

  -- 1) Return already-linked profile idempotently
  SELECT id INTO v_existing_id
  FROM public.studio_profiles
  WHERE auth_user_id = v_uid OR id = v_uid
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN v_existing_id;
  END IF;

  -- 2) Safe email claim for unlinked pre-existing Studio profiles (requires verified email)
  SELECT id, auth_user_id
  INTO v_existing_id, v_existing_auth
  FROM public.studio_profiles
  WHERE LOWER(email) = LOWER(v_email)
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    IF v_existing_auth IS NOT NULL AND v_existing_auth <> v_uid THEN
      RAISE EXCEPTION 'Email already linked to another identity';
    END IF;
    IF v_confirmed_at IS NULL THEN
      RAISE EXCEPTION 'Email verification required before linking existing Studio profile';
    END IF;

    UPDATE public.studio_profiles
    SET
      auth_user_id = v_uid,
      thrillz_user_id = COALESCE(thrillz_user_id, v_uid),
      email_verified_at = v_confirmed_at,
      auth_linked_at = NOW(),
      updated_at = NOW()
    WHERE id = v_existing_id;

    RETURN v_existing_id;
  END IF;

  -- 3) Fresh Studio onboarding: strictly constrain to public self-registration roles
  v_safe_role := CASE
    WHEN p_account_type IN ('client', 'registered_talent', 'independent_creative', 'crew_member', 'equipment_vendor')
      THEN p_account_type
    ELSE 'client'
  END;

  INSERT INTO public.studio_profiles (
    id, auth_user_id, email, full_name, phone, city, state, country,
    thrillz_user_id, email_verified_at, auth_linked_at, status
  )
  VALUES (
    v_uid,
    v_uid,
    LOWER(v_email),
    COALESCE(NULLIF(TRIM(p_full_name), ''), SPLIT_PART(v_email, '@', 1)),
    COALESCE(NULLIF(TRIM(p_phone), ''), 'Pending Phone'),
    COALESCE(NULLIF(TRIM(p_city), ''), 'Asaba'),
    COALESCE(NULLIF(TRIM(p_state), ''), 'Delta State'),
    COALESCE(NULLIF(TRIM(p_country), ''), 'Nigeria'),
    v_uid,
    v_confirmed_at,
    NOW(),
    'active'
  );

  INSERT INTO public.studio_user_roles (user_id, role, granted_by)
  VALUES (v_uid, v_safe_role, v_uid)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF v_safe_role IN ('registered_talent', 'independent_creative') THEN
    v_slug_base := REGEXP_REPLACE(LOWER(COALESCE(NULLIF(TRIM(p_full_name), ''), v_uid::TEXT)), '[^a-z0-9]+', '-', 'g');
    v_slug := TRIM(BOTH '-' FROM v_slug_base) || '-' || SUBSTRING(v_uid::TEXT, 1, 6);

    INSERT INTO public.studio_talents (
      user_id, slug, display_name, category, representation_status, verified, city, state
    )
    VALUES (
      v_uid,
      v_slug,
      COALESCE(NULLIF(TRIM(p_full_name), ''), SPLIT_PART(v_email, '@', 1)),
      COALESCE(NULLIF(TRIM(p_talent_category), ''), 'Creative Professional'),
      CASE WHEN v_safe_role = 'independent_creative' THEN 'independent' ELSE 'registered' END,
      FALSE,
      COALESCE(NULLIF(TRIM(p_city), ''), 'Asaba'),
      COALESCE(NULLIF(TRIM(p_state), ''), 'Delta State')
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN v_uid;
END;
$$;

REVOKE ALL ON FUNCTION studio_onboard_authenticated_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION studio_onboard_authenticated_user(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 5. Enable RLS across ALL studio_* tables (closing omissions from 0002)
ALTER TABLE studio_organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_client_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_production_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_production_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_crew_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_call_sheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talent_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talent_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talent_representations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_equipment_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_equipment_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_equipment_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_rental_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_rental_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_equipment_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_portfolio_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_content_pages ENABLE ROW LEVEL SECURITY;

-- 6. Upgrade core policies to resolve via studio_current_profile_id() & tighten checks
DROP POLICY IF EXISTS studio_profiles_select_own ON studio_profiles;
CREATE POLICY studio_profiles_select_own ON studio_profiles
  FOR SELECT USING (
    id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['studio_admin', 'super_admin', 'project_manager', 'production_manager'])
  );

DROP POLICY IF EXISTS studio_profiles_update_own ON studio_profiles;
CREATE POLICY studio_profiles_update_own ON studio_profiles
  FOR UPDATE USING (
    (id = public.studio_current_profile_id() AND studio_profile_is_active())
    OR studio_has_role(ARRAY['studio_admin', 'super_admin'])
  )
  WITH CHECK (
    id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['studio_admin', 'super_admin'])
  );

DROP POLICY IF EXISTS studio_roles_select ON studio_user_roles;
CREATE POLICY studio_roles_select ON studio_user_roles
  FOR SELECT USING (
    user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['studio_admin', 'super_admin'])
  );

-- Organisations & Clients
CREATE POLICY studio_organisations_select ON studio_organisations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_profiles sp WHERE sp.organisation_id = studio_organisations.id AND sp.id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_organisations_admin_write ON studio_organisations
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_role_permissions_read ON studio_role_permissions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY studio_role_permissions_admin ON studio_role_permissions
  FOR ALL USING (studio_has_role(ARRAY['super_admin']))
  WITH CHECK (studio_has_role(ARRAY['super_admin']));

CREATE POLICY studio_clients_select ON studio_clients
  FOR SELECT USING (
    profile_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_clients_admin_write ON studio_clients
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_client_contacts_select ON studio_client_contacts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_clients c WHERE c.id = client_id AND c.profile_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_client_contacts_admin_write ON studio_client_contacts
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']));

-- Public service & content catalogues
CREATE POLICY studio_service_categories_public_read ON studio_service_categories
  FOR SELECT USING (TRUE);
CREATE POLICY studio_service_categories_admin_write ON studio_service_categories
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_services_public_read ON studio_services
  FOR SELECT USING (active = TRUE OR studio_has_role(ARRAY['studio_admin', 'super_admin']));
CREATE POLICY studio_services_admin_write ON studio_services
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_portfolio_categories_public_read ON studio_portfolio_categories
  FOR SELECT USING (TRUE);
CREATE POLICY studio_portfolio_categories_admin_write ON studio_portfolio_categories
  FOR ALL USING (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));

CREATE POLICY studio_content_pages_public_read ON studio_content_pages
  FOR SELECT USING (published = TRUE OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));
CREATE POLICY studio_content_pages_admin_write ON studio_content_pages
  FOR ALL USING (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));

-- Enquiries & Briefs (prevent submitted_by_user_id spoofing)
DROP POLICY IF EXISTS studio_enquiries_select ON studio_enquiries;
CREATE POLICY studio_enquiries_select ON studio_enquiries
  FOR SELECT USING (
    submitted_by_user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin'])
  );

DROP POLICY IF EXISTS studio_enquiries_insert_any ON studio_enquiries;
CREATE POLICY studio_enquiries_insert_scoped ON studio_enquiries
  FOR INSERT WITH CHECK (
    submitted_by_user_id IS NULL
    OR submitted_by_user_id = public.studio_current_profile_id()
  );

CREATE POLICY studio_enquiries_admin_update ON studio_enquiries
  FOR UPDATE USING (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_briefs_select ON studio_creative_briefs
  FOR SELECT USING (
    submitted_by_user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_briefs_insert ON studio_creative_briefs
  FOR INSERT WITH CHECK (
    submitted_by_user_id IS NULL
    OR submitted_by_user_id = public.studio_current_profile_id()
  );

CREATE POLICY studio_briefs_admin_write ON studio_creative_briefs
  FOR UPDATE USING (studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin']));

-- Projects, Deliverables, Milestones, Tasks & Production Ops
DROP POLICY IF EXISTS studio_projects_select ON studio_projects;
CREATE POLICY studio_projects_select ON studio_projects
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_clients c WHERE c.id = studio_projects.client_id AND c.profile_id = public.studio_current_profile_id())
    OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = studio_projects.id AND pm.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_projects_staff_write ON studio_projects
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_project_members_select ON studio_project_members
  FOR SELECT USING (
    user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_project_members_staff_write ON studio_project_members
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_milestones_select ON studio_project_milestones
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM studio_projects p
      LEFT JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = project_id AND (
        c.profile_id = public.studio_current_profile_id()
        OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = p.id AND pm.user_id = public.studio_current_profile_id())
      )
    )
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_milestones_staff_write ON studio_project_milestones
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_tasks_select ON studio_project_tasks
  FOR SELECT USING (
    assignee_id = public.studio_current_profile_id()
    OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = studio_project_tasks.project_id AND pm.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_tasks_staff_write ON studio_project_tasks
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_deliverables_select ON studio_deliverables
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM studio_projects p
      LEFT JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = project_id AND (
        c.profile_id = public.studio_current_profile_id()
        OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = p.id AND pm.user_id = public.studio_current_profile_id())
      )
    )
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_deliverables_write ON studio_deliverables
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_prod_locations_select ON studio_production_locations
  FOR SELECT USING (
    studio_has_role(ARRAY['crew_member', 'project_manager', 'creative_director', 'production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_prod_locations_write ON studio_production_locations
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_prod_schedules_select ON studio_production_schedules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_crew_assignments ca WHERE ca.schedule_id = studio_production_schedules.id AND ca.crew_user_id = public.studio_current_profile_id())
    OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = studio_production_schedules.project_id AND pm.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_prod_schedules_write ON studio_production_schedules
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_crew_assignments_select ON studio_crew_assignments
  FOR SELECT USING (
    crew_user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_crew_assignments_write ON studio_crew_assignments
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_call_sheets_select ON studio_call_sheets
  FOR SELECT USING (
    (
      published = TRUE
      AND EXISTS (SELECT 1 FROM studio_crew_assignments ca WHERE ca.schedule_id = studio_call_sheets.schedule_id AND ca.crew_user_id = public.studio_current_profile_id())
    )
    OR studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_call_sheets_write ON studio_call_sheets
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

-- Talent, Opportunities, Applications & Bookings
DROP POLICY IF EXISTS studio_talents_select ON studio_talents;
CREATE POLICY studio_talents_select ON studio_talents
  FOR SELECT USING (
    verified = TRUE
    OR user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['creative_director', 'production_manager', 'project_manager', 'studio_admin', 'super_admin'])
  );

DROP POLICY IF EXISTS studio_talents_update_owner_or_admin ON studio_talents;
CREATE POLICY studio_talents_update_owner_or_admin ON studio_talents
  FOR UPDATE USING (
    (user_id = public.studio_current_profile_id() AND studio_profile_is_active())
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  )
  WITH CHECK (
    user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_talent_skills_select ON studio_talent_skills
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND (t.verified = TRUE OR t.user_id = public.studio_current_profile_id()))
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_talent_skills_write ON studio_talent_skills
  FOR ALL USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND t.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_talent_portfolios_select ON studio_talent_portfolios
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND (t.verified = TRUE OR t.user_id = public.studio_current_profile_id()))
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_talent_portfolios_write ON studio_talent_portfolios
  FOR ALL USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND t.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_talent_representations_select ON studio_talent_representations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND t.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['creative_director', 'finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_talent_representations_admin ON studio_talent_representations
  FOR ALL USING (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));

CREATE POLICY studio_talent_contracts_select ON studio_talent_contracts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND t.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['creative_director', 'finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_talent_contracts_admin ON studio_talent_contracts
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin', 'finance_officer']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin', 'finance_officer']));

CREATE POLICY studio_opportunities_select ON studio_opportunities
  FOR SELECT USING (
    status <> 'closed'
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_opportunities_write ON studio_opportunities
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin']));

CREATE POLICY studio_applications_select ON studio_opportunity_applications
  FOR SELECT USING (
    talent_user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_applications_insert_own ON studio_opportunity_applications
  FOR INSERT WITH CHECK (
    talent_user_id = public.studio_current_profile_id()
    AND studio_has_role(ARRAY['registered_talent', 'represented_talent', 'independent_creative', 'crew_member'])
  );
CREATE POLICY studio_applications_admin_update ON studio_opportunity_applications
  FOR UPDATE USING (studio_has_role(ARRAY['project_manager', 'creative_director', 'studio_admin', 'super_admin']));

CREATE POLICY studio_talent_bookings_select ON studio_talent_bookings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_talents t WHERE t.id = talent_id AND t.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_talent_bookings_write ON studio_talent_bookings
  FOR ALL USING (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin']));

-- Equipment, Vendors, Availability & Rentals
CREATE POLICY studio_equipment_categories_read ON studio_equipment_categories
  FOR SELECT USING (TRUE);
CREATE POLICY studio_equipment_categories_admin ON studio_equipment_categories
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_equipment_owners_select ON studio_equipment_owners
  FOR SELECT USING (
    user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_equipment_owners_write ON studio_equipment_owners
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

DROP POLICY IF EXISTS studio_equipment_select ON studio_equipment;
CREATE POLICY studio_equipment_select ON studio_equipment
  FOR SELECT USING (
    approval_status = 'approved'
    OR EXISTS (SELECT 1 FROM studio_equipment_owners o WHERE o.id = owner_id AND o.user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_equipment_vendor_insert ON studio_equipment
  FOR INSERT WITH CHECK (
    (
      approval_status = 'pending'
      AND EXISTS (SELECT 1 FROM studio_equipment_owners o WHERE o.id = owner_id AND o.user_id = public.studio_current_profile_id())
      AND studio_has_role(ARRAY['equipment_vendor'])
    )
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_equipment_admin_update ON studio_equipment
  FOR UPDATE USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_equipment_availability_read ON studio_equipment_availability
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_equipment e WHERE e.id = equipment_id AND e.approval_status = 'approved')
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_equipment_availability_write ON studio_equipment_availability
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

DROP POLICY IF EXISTS studio_rentals_select ON studio_rental_requests;
CREATE POLICY studio_rentals_select ON studio_rental_requests
  FOR SELECT USING (
    requester_user_id = public.studio_current_profile_id()
    OR EXISTS (
      SELECT 1 FROM studio_equipment e
      JOIN studio_equipment_owners o ON o.id = e.owner_id
      WHERE e.id = studio_rental_requests.equipment_id
        AND o.user_id = public.studio_current_profile_id()
    )
    OR studio_has_role(ARRAY['production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_rentals_insert ON studio_rental_requests
  FOR INSERT WITH CHECK (
    requester_user_id IS NULL
    OR requester_user_id = public.studio_current_profile_id()
  );
CREATE POLICY studio_rentals_admin_update ON studio_rental_requests
  FOR UPDATE USING (studio_has_role(ARRAY['production_manager', 'finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'finance_officer', 'studio_admin', 'super_admin']));

CREATE POLICY studio_rental_bookings_select ON studio_rental_bookings
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_rental_requests r WHERE r.id = rental_request_id AND r.requester_user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_rental_bookings_write ON studio_rental_bookings
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

CREATE POLICY studio_rental_transactions_select ON studio_rental_transactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_rental_requests r WHERE r.id = rental_request_id AND r.requester_user_id = public.studio_current_profile_id())
    OR studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_rental_transactions_write ON studio_rental_transactions
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

CREATE POLICY studio_equipment_maintenance_select ON studio_equipment_maintenance
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM studio_equipment e
      JOIN studio_equipment_owners o ON o.id = e.owner_id
      WHERE e.id = equipment_id AND o.user_id = public.studio_current_profile_id()
    )
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_equipment_maintenance_write ON studio_equipment_maintenance
  FOR ALL USING (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin']));

-- Finance, Quotations, Invoices, Payments, Expenses & Commissions
CREATE POLICY studio_quotations_select ON studio_quotations
  FOR SELECT USING (
    studio_has_role(ARRAY['finance_officer', 'project_manager', 'studio_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM studio_projects p
      JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = project_id AND c.profile_id = public.studio_current_profile_id()
    )
  );
CREATE POLICY studio_quotations_write ON studio_quotations
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

DROP POLICY IF EXISTS studio_invoices_select ON studio_invoices;
CREATE POLICY studio_invoices_select ON studio_invoices
  FOR SELECT USING (
    studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM studio_projects p
      JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = project_id AND c.profile_id = public.studio_current_profile_id()
    )
  );
CREATE POLICY studio_invoices_write ON studio_invoices
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

CREATE POLICY studio_payments_select ON studio_payments
  FOR SELECT USING (
    studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM studio_invoices i
      JOIN studio_projects p ON p.id = i.project_id
      JOIN studio_clients c ON c.id = p.client_id
      WHERE i.id = invoice_id AND c.profile_id = public.studio_current_profile_id()
    )
  );
CREATE POLICY studio_payments_write ON studio_payments
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

CREATE POLICY studio_expenses_finance_only ON studio_expenses
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

CREATE POLICY studio_commissions_select ON studio_commissions
  FOR SELECT USING (
    studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM studio_talent_bookings tb
      JOIN studio_talents t ON t.id = tb.talent_id
      WHERE tb.id = talent_booking_id AND t.user_id = public.studio_current_profile_id()
    )
  );
CREATE POLICY studio_commissions_write ON studio_commissions
  FOR ALL USING (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin']));

-- Documents, Messages & Notifications
CREATE POLICY studio_documents_select ON studio_documents
  FOR SELECT USING (
    owner_user_id = public.studio_current_profile_id()
    OR (
      access_level = 'project_team'
      AND EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = studio_documents.project_id AND pm.user_id = public.studio_current_profile_id())
    )
    OR studio_has_role(ARRAY['studio_admin', 'super_admin', 'project_manager', 'finance_officer'])
  );
CREATE POLICY studio_documents_insert_own ON studio_documents
  FOR INSERT WITH CHECK (
    owner_user_id = public.studio_current_profile_id()
    OR studio_has_role(ARRAY['studio_admin', 'super_admin', 'project_manager'])
  );

DROP POLICY IF EXISTS studio_notifications_own ON studio_notifications;
CREATE POLICY studio_notifications_own ON studio_notifications
  FOR ALL USING (user_id = public.studio_current_profile_id())
  WITH CHECK (user_id = public.studio_current_profile_id());

CREATE POLICY studio_messages_select ON studio_messages
  FOR SELECT USING (
    sender_user_id = public.studio_current_profile_id()
    OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = studio_messages.project_id AND pm.user_id = public.studio_current_profile_id())
    OR EXISTS (
      SELECT 1 FROM studio_projects p
      JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = studio_messages.project_id AND c.profile_id = public.studio_current_profile_id()
    )
    OR studio_has_role(ARRAY['project_manager', 'production_manager', 'studio_admin', 'super_admin'])
  );
CREATE POLICY studio_messages_insert ON studio_messages
  FOR INSERT WITH CHECK (
    sender_user_id = public.studio_current_profile_id()
    AND studio_profile_is_active()
  );

-- Business Interest Requests (prevent spoofing / read by staff only)
DROP POLICY IF EXISTS studio_biz_interest_insert_any ON studio_business_interest_requests;
CREATE POLICY studio_biz_interest_insert_public ON studio_business_interest_requests
  FOR INSERT WITH CHECK (
    status = 'submitted'
    AND linked_enquiry_id IS NULL
  );
