-- ============================================================================
-- THRiLLZ Creative Studio (studio.thrillz.org)
-- Migration 0001: Core Relational Schema (Isolated studio_* Namespace)
-- Safe for coexistence with existing thrillz.org tables on shared Supabase.
-- Default Country: NG | Default Currency: NGN | Default Timezone: Africa/Lagos
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Reusable updated_at trigger
CREATE OR REPLACE FUNCTION studio_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Identity, Organisations & RBAC
CREATE TABLE IF NOT EXISTS studio_organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT,
  website TEXT,
  city TEXT NOT NULL DEFAULT 'Lagos',
  country TEXT NOT NULL DEFAULT 'Nigeria',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_profiles (
  id UUID PRIMARY KEY, -- references auth.users(id) when linked to Supabase Auth
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Lagos',
  country TEXT NOT NULL DEFAULT 'Nigeria',
  organisation_id UUID REFERENCES studio_organisations(id) ON DELETE SET NULL,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (
    role IN (
      'client', 'registered_talent', 'represented_talent', 'independent_creative',
      'crew_member', 'equipment_vendor', 'project_manager', 'creative_director',
      'production_manager', 'finance_officer', 'studio_admin', 'super_admin'
    )
  ),
  granted_by UUID REFERENCES studio_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS studio_role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  permission TEXT NOT NULL,
  UNIQUE (role, permission)
);

-- 2. CRM, Clients, Enquiries & Briefs
CREATE TABLE IF NOT EXISTS studio_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  organisation_id UUID REFERENCES studio_organisations(id) ON DELETE SET NULL,
  account_manager_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  client_type TEXT NOT NULL DEFAULT 'corporate' CHECK (client_type IN ('corporate', 'individual', 'agency')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_client_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES studio_clients(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  role_title TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  division_number TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES studio_service_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  submitted_by_user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  client_id UUID REFERENCES studio_clients(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  organisation_name TEXT NOT NULL,
  division_slug TEXT NOT NULL CHECK (division_slug IN ('production', 'creative-strategy', 'talent', 'equipment', 'experiences')),
  service_interest TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Lagos',
  country TEXT NOT NULL DEFAULT 'Nigeria',
  budget_range TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN' CHECK (currency IN ('NGN', 'USD', 'GBP', 'EUR')),
  target_date DATE,
  brief_summary TEXT NOT NULL,
  lead_status TEXT NOT NULL DEFAULT 'new' CHECK (lead_status IN ('new', 'contacted', 'qualified', 'proposal_sent', 'negotiation', 'won', 'lost')),
  assigned_manager_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_creative_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID REFERENCES studio_enquiries(id) ON DELETE SET NULL,
  submitted_by_user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  objectives TEXT NOT NULL,
  target_audience TEXT,
  deliverables_requested TEXT,
  reference_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'reviewed', 'approved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Projects & Production Management
CREATE TABLE IF NOT EXISTS studio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client_id UUID REFERENCES studio_clients(id) ON DELETE SET NULL,
  division_slug TEXT NOT NULL CHECK (division_slug IN ('production', 'creative-strategy', 'talent', 'equipment', 'experiences')),
  category TEXT NOT NULL,
  project_manager_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  creative_brief_id UUID REFERENCES studio_creative_briefs(id) ON DELETE SET NULL,
  budget_minor BIGINT NOT NULL DEFAULT 0 CHECK (budget_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN' CHECK (currency IN ('NGN', 'USD', 'GBP', 'EUR')),
  start_date DATE,
  target_completion_date DATE,
  status TEXT NOT NULL DEFAULT 'enquiry' CHECK (
    status IN ('enquiry', 'briefing', 'proposal', 'approved', 'pre_production', 'production', 'post_production', 'client_review', 'completed', 'on_hold', 'cancelled')
  ),
  city TEXT NOT NULL DEFAULT 'Lagos',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  project_role TEXT NOT NULL,
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS studio_project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date DATE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS studio_project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  assignee_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'revision_requested', 'approved')),
  approved_by UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_production_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Nigeria',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_production_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES studio_projects(id) ON DELETE CASCADE,
  location_id UUID REFERENCES studio_production_locations(id) ON DELETE SET NULL,
  shoot_date DATE NOT NULL,
  call_time TIME NOT NULL,
  wrap_time TIME,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_crew_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES studio_production_schedules(id) ON DELETE CASCADE,
  crew_user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  department_role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'confirmed', 'completed', 'cancelled')),
  UNIQUE (schedule_id, crew_user_id)
);

CREATE TABLE IF NOT EXISTS studio_call_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES studio_production_schedules(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  emergency_contact TEXT,
  weather_notes TEXT,
  document_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Talent Management & Representation
CREATE TABLE IF NOT EXISTS studio_talents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES studio_profiles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  representation_status TEXT NOT NULL DEFAULT 'registered' CHECK (
    representation_status IN ('registered', 'verified', 'represented', 'independent')
  ),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  bio TEXT,
  experience_years INTEGER NOT NULL DEFAULT 0,
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK (
    availability_status IN ('available', 'booked', 'on_location', 'unavailable')
  ),
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_talent_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID NOT NULL REFERENCES studio_talents(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  UNIQUE (talent_id, skill_name)
);

CREATE TABLE IF NOT EXISTS studio_talent_portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID NOT NULL REFERENCES studio_talents(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  format TEXT NOT NULL,
  year INTEGER,
  media_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_talent_representations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID NOT NULL REFERENCES studio_talents(id) ON DELETE CASCADE,
  approved_by UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'terminated')),
  commission_rate_bps INTEGER NOT NULL DEFAULT 2000,
  effective_from DATE,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_talent_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID NOT NULL REFERENCES studio_talents(id) ON DELETE CASCADE,
  representation_id UUID REFERENCES studio_talent_representations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  document_url TEXT,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  division_slug TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  shoot_dates TEXT,
  compensation_label TEXT,
  description TEXT NOT NULL,
  requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'shortlisting', 'closed')),
  created_by UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_opportunity_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES studio_opportunities(id) ON DELETE CASCADE,
  talent_user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'selected', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (opportunity_id, talent_user_id)
);

CREATE TABLE IF NOT EXISTS studio_talent_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_id UUID NOT NULL REFERENCES studio_talents(id) ON DELETE CASCADE,
  project_id UUID REFERENCES studio_projects(id) ON DELETE SET NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  fee_minor BIGINT NOT NULL DEFAULT 0 CHECK (fee_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Equipment & Production Resources
CREATE TABLE IF NOT EXISTS studio_equipment_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS studio_equipment_owners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  owner_name TEXT NOT NULL,
  ownership_type TEXT NOT NULL CHECK (ownership_type IN ('studio_owned', 'partner_vendor')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_id UUID REFERENCES studio_equipment_categories(id) ON DELETE SET NULL,
  owner_id UUID REFERENCES studio_equipment_owners(id) ON DELETE SET NULL,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  condition TEXT NOT NULL DEFAULT 'mint' CHECK (condition IN ('mint', 'good', 'maintenance_required')),
  daily_rate_minor BIGINT NOT NULL CHECK (daily_rate_minor >= 0),
  security_deposit_minor BIGINT NOT NULL DEFAULT 0 CHECK (security_deposit_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN' CHECK (currency IN ('NGN', 'USD', 'GBP', 'EUR')),
  location_city TEXT NOT NULL DEFAULT 'Lagos',
  specs JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_equipment_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES studio_equipment(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  block_type TEXT NOT NULL CHECK (block_type IN ('confirmed_booking', 'maintenance')),
  reference TEXT,
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS studio_rental_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  equipment_id UUID NOT NULL REFERENCES studio_equipment(id) ON DELETE CASCADE,
  requester_user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  requester_phone TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  estimated_rental_minor BIGINT NOT NULL CHECK (estimated_rental_minor >= 0),
  security_deposit_minor BIGINT NOT NULL CHECK (security_deposit_minor >= 0),
  total_quoted_minor BIGINT NOT NULL CHECK (total_quoted_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (
    status IN ('enquiry', 'pending_approval', 'quotation', 'awaiting_payment', 'confirmed', 'checked_out', 'returned', 'completed', 'cancelled')
  ),
  project_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS studio_rental_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_request_id UUID NOT NULL UNIQUE REFERENCES studio_rental_requests(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES studio_equipment(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  handover_condition TEXT,
  return_condition TEXT,
  damage_notes TEXT,
  checked_out_at TIMESTAMPTZ,
  returned_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS studio_rental_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_request_id UUID NOT NULL REFERENCES studio_rental_requests(id) ON DELETE CASCADE,
  amount_minor BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('rental_charge', 'deposit_hold', 'deposit_refund', 'damage_fee')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_equipment_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID NOT NULL REFERENCES studio_equipment(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- 6. Finance, Documents, Notifications, Audit & CMS
CREATE TABLE IF NOT EXISTS studio_quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  project_id UUID REFERENCES studio_projects(id) ON DELETE SET NULL,
  enquiry_id UUID REFERENCES studio_enquiries(id) ON DELETE SET NULL,
  subtotal_minor BIGINT NOT NULL DEFAULT 0,
  tax_minor BIGINT NOT NULL DEFAULT 0,
  total_minor BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  project_id UUID REFERENCES studio_projects(id) ON DELETE SET NULL,
  quotation_id UUID REFERENCES studio_quotations(id) ON DELETE SET NULL,
  amount_minor BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'void')),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES studio_invoices(id) ON DELETE CASCADE,
  amount_minor BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  provider TEXT NOT NULL DEFAULT 'manual_bank_transfer',
  provider_reference TEXT,
  verified_by UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES studio_projects(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  recorded_by UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_booking_id UUID REFERENCES studio_talent_bookings(id) ON DELETE CASCADE,
  gross_amount_minor BIGINT NOT NULL,
  commission_minor BIGINT NOT NULL,
  net_talent_minor BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'accrued' CHECK (status IN ('accrued', 'settled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  project_id UUID REFERENCES studio_projects(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  access_level TEXT NOT NULL DEFAULT 'restricted' CHECK (access_level IN ('private', 'project_team', 'admin_only')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES studio_projects(id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES studio_profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES studio_profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_portfolio_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS studio_portfolio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client_name TEXT NOT NULL,
  category TEXT NOT NULL,
  division_slug TEXT NOT NULL,
  year INTEGER NOT NULL,
  location TEXT NOT NULL,
  summary TEXT NOT NULL,
  challenge TEXT,
  execution TEXT,
  outcome_metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  credits JSONB NOT NULL DEFAULT '[]'::jsonb,
  cover_image TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_content_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  body JSONB NOT NULL DEFAULT '{}'::jsonb,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studio_system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_studio_enquiries_status ON studio_enquiries(lead_status);
CREATE INDEX IF NOT EXISTS idx_studio_projects_status ON studio_projects(status);
CREATE INDEX IF NOT EXISTS idx_studio_talents_status ON studio_talents(representation_status, verified);
CREATE INDEX IF NOT EXISTS idx_studio_equipment_approval ON studio_equipment(approval_status);
CREATE INDEX IF NOT EXISTS idx_studio_rental_dates ON studio_equipment_availability(equipment_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_studio_notifications_user ON studio_notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_studio_activity_created ON studio_activity_logs(created_at DESC);
