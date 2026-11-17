-- ============================================================================
-- THRiLLZ Creative Studio (studio.thrillz.org)
-- Migration 0002: Row Level Security (RLS) Policies
-- Least-privilege enforcement: never trust client-submitted role headers.
-- ============================================================================

CREATE OR REPLACE FUNCTION studio_has_role(target_roles TEXT[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM studio_user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = ANY(target_roles)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Enable RLS across all sensitive tables
ALTER TABLE studio_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_creative_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talents ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talent_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_talent_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_system_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: owners read/update own profile; studio admins manage all
CREATE POLICY studio_profiles_select_own ON studio_profiles
  FOR SELECT USING (
    id = auth.uid() OR studio_has_role(ARRAY['studio_admin', 'super_admin', 'project_manager', 'production_manager'])
  );

CREATE POLICY studio_profiles_update_own ON studio_profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Roles: read own; only super_admin can insert/update/delete roles
CREATE POLICY studio_roles_select ON studio_user_roles
  FOR SELECT USING (user_id = auth.uid() OR studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_roles_manage_super_admin ON studio_user_roles
  FOR ALL USING (studio_has_role(ARRAY['super_admin']))
  WITH CHECK (studio_has_role(ARRAY['super_admin']));

-- Portfolio: public reads published only; creative/admin manages all
CREATE POLICY studio_portfolio_public_read ON studio_portfolio_projects
  FOR SELECT USING (published = TRUE OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));

CREATE POLICY studio_portfolio_admin_write ON studio_portfolio_projects
  FOR ALL USING (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin']));

-- Talents: public reads verified/represented profiles via sanitized views; owners & admins manage
CREATE POLICY studio_talents_select ON studio_talents
  FOR SELECT USING (
    verified = TRUE
    OR user_id = auth.uid()
    OR studio_has_role(ARRAY['creative_director', 'production_manager', 'project_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_talents_update_owner_or_admin ON studio_talents
  FOR UPDATE USING (
    user_id = auth.uid() OR studio_has_role(ARRAY['creative_director', 'studio_admin', 'super_admin'])
  );

-- Enquiries: submitter views own; CRM/admin views all; anyone may submit via public API
CREATE POLICY studio_enquiries_select ON studio_enquiries
  FOR SELECT USING (
    submitted_by_user_id = auth.uid()
    OR studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin'])
  );

CREATE POLICY studio_enquiries_insert_any ON studio_enquiries
  FOR INSERT WITH CHECK (TRUE);

-- Projects: assigned client, project members, or staff
CREATE POLICY studio_projects_select ON studio_projects
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM studio_clients c WHERE c.id = client_id AND c.profile_id = auth.uid())
    OR EXISTS (SELECT 1 FROM studio_project_members pm WHERE pm.project_id = id AND pm.user_id = auth.uid())
    OR studio_has_role(ARRAY['project_manager', 'creative_director', 'production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );

-- Equipment: public reads approved; vendor reads own; admin manages all
CREATE POLICY studio_equipment_select ON studio_equipment
  FOR SELECT USING (
    approval_status = 'approved'
    OR EXISTS (SELECT 1 FROM studio_equipment_owners o WHERE o.id = owner_id AND o.user_id = auth.uid())
    OR studio_has_role(ARRAY['production_manager', 'studio_admin', 'super_admin'])
  );

-- Rental requests: requester, equipment vendor, or admin/finance
CREATE POLICY studio_rentals_select ON studio_rental_requests
  FOR SELECT USING (
    requester_user_id = auth.uid()
    OR studio_has_role(ARRAY['production_manager', 'finance_officer', 'studio_admin', 'super_admin'])
  );

-- Finance: strictly finance_officer, studio_admin, super_admin (and client for own invoices)
CREATE POLICY studio_invoices_select ON studio_invoices
  FOR SELECT USING (
    studio_has_role(ARRAY['finance_officer', 'studio_admin', 'super_admin'])
    OR EXISTS (
      SELECT 1 FROM studio_projects p
      JOIN studio_clients c ON c.id = p.client_id
      WHERE p.id = project_id AND c.profile_id = auth.uid()
    )
  );

-- Notifications: strictly owner
CREATE POLICY studio_notifications_own ON studio_notifications
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Audit logs: strictly studio_admin & super_admin
CREATE POLICY studio_audit_admin_read ON studio_activity_logs
  FOR SELECT USING (studio_has_role(ARRAY['studio_admin', 'super_admin']));

-- System settings: strictly super_admin & studio_admin
CREATE POLICY studio_settings_admin ON studio_system_settings
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin']));
