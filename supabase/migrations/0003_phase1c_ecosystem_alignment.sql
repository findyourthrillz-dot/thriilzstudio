-- ============================================================================
-- THRiLLZ Creative Studio (studio.thrillz.org)
-- Migration 0003: Phase 1C Master Brand, Delta State Geography & Ecosystem Bridge
-- Strictly ADDITIVE migration preserving all Phase 1 tables & existing thrillz.org schemas.
-- Initial Operating State: Delta State, Nigeria (Asaba, Warri, Abraka, Ughelli)
-- ============================================================================

-- 1. Correct Default Geographical Assumptions (Lagos -> Asaba / Delta State)
ALTER TABLE studio_organisations
  ALTER COLUMN city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State',
  ADD COLUMN IF NOT EXISTS thrillz_business_id TEXT;

ALTER TABLE studio_profiles
  ALTER COLUMN city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State',
  ADD COLUMN IF NOT EXISTS thrillz_user_id UUID;

ALTER TABLE studio_clients
  ADD COLUMN IF NOT EXISTS thrillz_business_id TEXT;

ALTER TABLE studio_enquiries
  ALTER COLUMN city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State',
  ADD COLUMN IF NOT EXISTS is_thrillz_business BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS thrillz_business_id TEXT,
  ADD COLUMN IF NOT EXISTS thrillz_business_name TEXT;

ALTER TABLE studio_projects
  ALTER COLUMN city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State';

ALTER TABLE studio_production_locations
  ALTER COLUMN city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State';

ALTER TABLE studio_talents
  ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State',
  ADD COLUMN IF NOT EXISTS thrillz_partner_id TEXT;

ALTER TABLE studio_equipment
  ALTER COLUMN location_city SET DEFAULT 'Asaba',
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Delta State',
  ADD COLUMN IF NOT EXISTS thrillz_vendor_id TEXT;

-- 2. Configurable Delta State Launch Cities & Future Expansion Locations
CREATE TABLE IF NOT EXISTS studio_service_locations (
  id TEXT PRIMARY KEY,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Delta State',
  country TEXT NOT NULL DEFAULT 'Nigeria',
  region_label TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 99,
  tier TEXT NOT NULL DEFAULT 'supported_expansion' CHECK (
    tier IN ('primary_launch', 'simultaneous_launch', 'supported_expansion', 'external_expansion')
  ),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (city, country)
);

INSERT INTO studio_service_locations (id, city, state, country, region_label, priority, tier, active)
VALUES
  ('loc-ng-asb', 'Asaba', 'Delta State', 'Nigeria', 'Primary Launch Market · Capital & Film Hub', 1, 'primary_launch', TRUE),
  ('loc-ng-wrr', 'Warri', 'Delta State', 'Nigeria', 'Simultaneous Launch Hub · Commercial & Events', 2, 'simultaneous_launch', TRUE),
  ('loc-ng-abr', 'Abraka', 'Delta State', 'Nigeria', 'Supported Expansion · Campus & Retreat Corridor', 3, 'supported_expansion', TRUE),
  ('loc-ng-ugh', 'Ughelli', 'Delta State', 'Nigeria', 'Supported Expansion · Heritage & Regional Growth', 4, 'supported_expansion', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 3. Configurable Division-by-City Service Coverage Rules
CREATE TABLE IF NOT EXISTS studio_division_city_coverage (
  id TEXT PRIMARY KEY,
  division_slug TEXT NOT NULL CHECK (
    division_slug IN ('production', 'creative-strategy', 'talent', 'equipment', 'experiences')
  ),
  city TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  mode TEXT NOT NULL DEFAULT 'full_unit' CHECK (
    mode IN ('full_unit', 'remote_hybrid', 'location_derived', 'on_request')
  ),
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (division_slug, city)
);

INSERT INTO studio_division_city_coverage (id, division_slug, city, active, mode, notes)
VALUES
  ('cov-prod-asaba', 'production', 'Asaba', TRUE, 'full_unit', 'Primary commercial, film & Nollywood-corridor production desk'),
  ('cov-prod-warri', 'production', 'Warri', TRUE, 'full_unit', 'Simultaneous production unit & mobile field crew coverage'),
  ('cov-prod-abraka', 'production', 'Abraka', FALSE, 'on_request', 'Location shoots & retreats scoped from Asaba/Warri units'),
  ('cov-prod-ughelli', 'production', 'Ughelli', FALSE, 'on_request', 'Documentary & commercial shoots dispatched by prior booking'),
  ('cov-strat-asaba', 'creative-strategy', 'Asaba', TRUE, 'full_unit', 'Brand strategy, creative direction & campaign management'),
  ('cov-strat-warri', 'creative-strategy', 'Warri', TRUE, 'full_unit', 'Commercial campaign development & social strategy'),
  ('cov-strat-abraka', 'creative-strategy', 'Abraka', TRUE, 'remote_hybrid', 'Hybrid brand strategy & campus campaign consulting'),
  ('cov-strat-ughelli', 'creative-strategy', 'Ughelli', TRUE, 'remote_hybrid', 'Regional brand storytelling & digital campaign planning'),
  ('cov-tal-asaba', 'talent', 'Asaba', TRUE, 'location_derived', 'Availability derived from verified talent stationed in Asaba'),
  ('cov-tal-warri', 'talent', 'Warri', TRUE, 'location_derived', 'Availability derived from verified talent stationed in Warri'),
  ('cov-tal-abraka', 'talent', 'Abraka', TRUE, 'location_derived', 'Supported talent intake & verified campus/creative roster'),
  ('cov-tal-ughelli', 'talent', 'Ughelli', TRUE, 'location_derived', 'Supported talent intake & cultural creator roster'),
  ('cov-eq-asaba', 'equipment', 'Asaba', TRUE, 'location_derived', 'Availability derived from approved Asaba studio & vendor kits'),
  ('cov-eq-warri', 'equipment', 'Warri', TRUE, 'location_derived', 'Availability derived from approved Warri vendor & mobile kits'),
  ('cov-eq-abraka', 'equipment', 'Abraka', FALSE, 'on_request', 'Kit dispatch from Asaba/Warri subject to transport schedule'),
  ('cov-eq-ughelli', 'equipment', 'Ughelli', FALSE, 'on_request', 'Kit dispatch from Warri/Asaba subject to transport schedule'),
  ('cov-exp-asaba', 'experiences', 'Asaba', TRUE, 'full_unit', 'Brand activations, pop-ups & event production capacity'),
  ('cov-exp-warri', 'experiences', 'Warri', TRUE, 'full_unit', 'Live hospitality, music & commercial experiential staging'),
  ('cov-exp-abraka', 'experiences', 'Abraka', TRUE, 'on_request', 'Retreat & campus activation execution via Delta ops team'),
  ('cov-exp-ughelli', 'experiences', 'Ughelli', FALSE, 'on_request', 'Expansion activation staging subject to operational capacity')
ON CONFLICT (division_slug, city) DO NOTHING;

-- 4. Ecosystem Integration: Registered THRiLLZ Business Service Interest Table
CREATE TABLE IF NOT EXISTS studio_business_interest_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  thrillz_business_id TEXT,
  business_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Asaba',
  state TEXT NOT NULL DEFAULT 'Delta State',
  division_slug TEXT NOT NULL CHECK (
    division_slug IN ('production', 'creative-strategy', 'talent', 'equipment', 'experiences')
  ),
  service_requested TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'reviewed', 'converted_to_enquiry', 'archived')
  ),
  linked_enquiry_id UUID REFERENCES studio_enquiries(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for Ecosystem Mapping & Geographical Filtering
CREATE INDEX IF NOT EXISTS idx_studio_profiles_thrillz_user ON studio_profiles(thrillz_user_id) WHERE thrillz_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_studio_enquiries_city ON studio_enquiries(city);
CREATE INDEX IF NOT EXISTS idx_studio_projects_city ON studio_projects(city);
CREATE INDEX IF NOT EXISTS idx_studio_equipment_city ON studio_equipment(location_city);
CREATE INDEX IF NOT EXISTS idx_studio_talents_city ON studio_talents(city);

-- Row Level Security for new Phase 1C tables
ALTER TABLE studio_service_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_division_city_coverage ENABLE ROW LEVEL SECURITY;
ALTER TABLE studio_business_interest_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY studio_locations_public_read ON studio_service_locations
  FOR SELECT USING (active = TRUE OR studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_locations_admin_write ON studio_service_locations
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_coverage_public_read ON studio_division_city_coverage
  FOR SELECT USING (TRUE);

CREATE POLICY studio_coverage_admin_write ON studio_division_city_coverage
  FOR ALL USING (studio_has_role(ARRAY['studio_admin', 'super_admin']))
  WITH CHECK (studio_has_role(ARRAY['studio_admin', 'super_admin']));

CREATE POLICY studio_biz_interest_insert_any ON studio_business_interest_requests
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY studio_biz_interest_admin_select ON studio_business_interest_requests
  FOR SELECT USING (studio_has_role(ARRAY['project_manager', 'studio_admin', 'super_admin']));
