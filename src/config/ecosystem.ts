import type { CurrencyCode, DivisionSlug, LaunchCityTier } from '../shared/types';

export interface LaunchCityDefinition {
  city: string;
  state: string;
  country: string;
  priority: number;
  tier: LaunchCityTier;
  tierLabel: string;
  regionLabel: string;
  operationalSummary: string;
}

export const DELTA_LAUNCH_CITIES: LaunchCityDefinition[] = [
  {
    city: 'Asaba',
    state: 'Delta State',
    country: 'Nigeria',
    priority: 1,
    tier: 'primary_launch',
    tierLabel: 'Primary Launch Market',
    regionLabel: 'Primary Launch Market · Capital & Film Hub',
    operationalSummary:
      'Primary commercial production, creative strategy, and Nollywood-corridor studio operations.',
  },
  {
    city: 'Warri',
    state: 'Delta State',
    country: 'Nigeria',
    priority: 2,
    tier: 'simultaneous_launch',
    tierLabel: 'Simultaneous Rollout',
    regionLabel: 'Simultaneous Launch Hub · Commercial & Events',
    operationalSummary:
      'Simultaneous live production, experiential brand activations, and regional crew & equipment staging.',
  },
  {
    city: 'Abraka',
    state: 'Delta State',
    country: 'Nigeria',
    priority: 3,
    tier: 'supported_expansion',
    tierLabel: 'Supported Expansion',
    regionLabel: 'Supported Expansion · Campus & Retreat Corridor',
    operationalSummary:
      'Supported expansion market for creative campaigns, campus activations, talent intake, and location shoots.',
  },
  {
    city: 'Ughelli',
    state: 'Delta State',
    country: 'Nigeria',
    priority: 4,
    tier: 'supported_expansion',
    tierLabel: 'Supported Expansion',
    regionLabel: 'Supported Expansion · Heritage & Regional Growth',
    operationalSummary:
      'Supported expansion market for documentary units, cultural activations, and registered creator onboarding.',
  },
];

export interface EcosystemNavLink {
  label: string;
  href: string;
  description: string;
}

export interface EcosystemHookDescriptor {
  id: 'shared_auth' | 'business_directory' | 'talent_sync' | 'bookings_sync' | 'trail_integration' | 'notifications_sync';
  title: string;
  status: 'implemented_contract' | 'prepared_pending_shared_env' | 'requires_parent_repo_access';
  summary: string;
  notes: string;
}

export const THRILLZ_ECOSYSTEM_CONFIG = {
  parentBrand: 'THRiLLZ',
  parentUrl: 'https://thrillz.org',
  studioUrl: 'https://studio.thrillz.org',
  divisionName: 'The Creative Arm of THRiLLZ',
  parentSlogan: 'FIND YOUR THRILL.',
  trailSlogan: 'EVERY THRILL LEAVES A TRAIL.',
  ecosystemTagline: 'FIND YOUR THRILL.',
  supportEmail: 'findyourthrillz@gmail.com',
  studioEmail: 'studio@thrillz.org',
  geography: {
    defaultCity: 'Asaba',
    defaultState: 'Delta State',
    defaultCountry: 'Nigeria',
    defaultTimezone: 'Africa/Lagos',
    defaultCurrency: 'NGN' as CurrencyCode,
    launchCities: DELTA_LAUNCH_CITIES,
  },
  parentNavigationLinks: [
    {
      label: 'THRiLLZ Platform',
      href: 'https://thrillz.org',
      description: 'THRiLLZ — FIND YOUR THRILL. Return to the main THRiLLZ discovery and lifestyle ecosystem',
    },
    {
      label: 'Discover Delta',
      href: 'https://thrillz.org/discover',
      description: 'Explore businesses, hospitality, and events across Asaba, Warri, Abraka, and Ughelli',
    },
    {
      label: 'THRiLLZ TRAIL',
      href: 'https://thrillz.org/trail',
      description: 'TRAIL — EVERY THRILL LEAVES A TRAIL. Experience footprints, verified check-ins, and personal memory archives',
    },
    {
      label: 'Partner With THRiLLZ',
      href: 'https://thrillz.org/apply/partner',
      description: 'Register venues, vendors, and commercial partners on thrillz.org',
    },
  ] as EcosystemNavLink[],
  defaultDivisionCityCoverage: [
    // Production & Entertainment — Asaba (Primary) & Warri (Simultaneous); scoped on request in Abraka & Ughelli
    { divisionSlug: 'production' as DivisionSlug, city: 'Asaba', active: true, mode: 'full_unit' as const, notes: 'Active commercial, film & Nollywood-corridor production desk' },
    { divisionSlug: 'production' as DivisionSlug, city: 'Warri', active: true, mode: 'full_unit' as const, notes: 'Simultaneous production unit & mobile field crew coverage' },
    { divisionSlug: 'production' as DivisionSlug, city: 'Abraka', active: false, mode: 'on_request' as const, notes: 'Location shoots & retreats scoped from Asaba/Warri units' },
    { divisionSlug: 'production' as DivisionSlug, city: 'Ughelli', active: false, mode: 'on_request' as const, notes: 'Documentary & commercial shoots dispatched by prior booking' },

    // Creative Media & Strategy — Available across all 4 Delta launch cities
    { divisionSlug: 'creative-strategy' as DivisionSlug, city: 'Asaba', active: true, mode: 'full_unit' as const, notes: 'Brand strategy, creative direction & campaign management' },
    { divisionSlug: 'creative-strategy' as DivisionSlug, city: 'Warri', active: true, mode: 'full_unit' as const, notes: 'Commercial campaign development & social strategy' },
    { divisionSlug: 'creative-strategy' as DivisionSlug, city: 'Abraka', active: true, mode: 'remote_hybrid' as const, notes: 'Hybrid brand strategy & campus campaign consulting' },
    { divisionSlug: 'creative-strategy' as DivisionSlug, city: 'Ughelli', active: true, mode: 'remote_hybrid' as const, notes: 'Regional brand storytelling & digital campaign planning' },

    // Talent Management — Dynamic from verified talent directory; active onboarding in all 4 launch cities
    { divisionSlug: 'talent' as DivisionSlug, city: 'Asaba', active: true, mode: 'location_derived' as const, notes: 'Availability derived from verified talent stationed in Asaba' },
    { divisionSlug: 'talent' as DivisionSlug, city: 'Warri', active: true, mode: 'location_derived' as const, notes: 'Availability derived from verified talent stationed in Warri' },
    { divisionSlug: 'talent' as DivisionSlug, city: 'Abraka', active: true, mode: 'location_derived' as const, notes: 'Supported talent intake & verified campus/creative roster' },
    { divisionSlug: 'talent' as DivisionSlug, city: 'Ughelli', active: true, mode: 'location_derived' as const, notes: 'Supported talent intake & cultural creator roster' },

    // Equipment & Production Resources — Dynamic from approved inventory locationCity
    { divisionSlug: 'equipment' as DivisionSlug, city: 'Asaba', active: true, mode: 'location_derived' as const, notes: 'Availability derived from approved Asaba studio & vendor kits' },
    { divisionSlug: 'equipment' as DivisionSlug, city: 'Warri', active: true, mode: 'location_derived' as const, notes: 'Availability derived from approved Warri vendor & mobile kits' },
    { divisionSlug: 'equipment' as DivisionSlug, city: 'Abraka', active: false, mode: 'on_request' as const, notes: 'Kit dispatch from Asaba/Warri subject to transport schedule' },
    { divisionSlug: 'equipment' as DivisionSlug, city: 'Ughelli', active: false, mode: 'on_request' as const, notes: 'Kit dispatch from Warri/Asaba subject to transport schedule' },

    // Experiences & Creative Activations — Asaba & Warri active; Abraka/Ughelli capacity-dependent
    { divisionSlug: 'experiences' as DivisionSlug, city: 'Asaba', active: true, mode: 'full_unit' as const, notes: 'Brand activations, pop-ups & event production capacity' },
    { divisionSlug: 'experiences' as DivisionSlug, city: 'Warri', active: true, mode: 'full_unit' as const, notes: 'Live hospitality, music & commercial experiential staging' },
    { divisionSlug: 'experiences' as DivisionSlug, city: 'Abraka', active: true, mode: 'on_request' as const, notes: 'Retreat & campus activation execution via Delta ops team' },
    { divisionSlug: 'experiences' as DivisionSlug, city: 'Ughelli', active: false, mode: 'on_request' as const, notes: 'Expansion activation staging subject to operational capacity' },
  ],
  integrationHooks: [
    {
      id: 'shared_auth',
      title: 'Shared THRiLLZ Supabase User Identity',
      status: 'implemented_contract',
      summary: 'Browser and Express server authenticate via shared THRiLLZ Supabase Auth and map auth.uid() into isolated studio_profiles.',
      notes: 'Legacy custom password/cookie auth removed. Protected API routes verify Supabase Bearer tokens via auth.getUser(token); Studio roles remain isolated from thrillz.org roles via migration 0004_shared_supabase_auth_and_rls.sql.',
    },
    {
      id: 'business_directory',
      title: 'THRiLLZ Registered Business Service Intake',
      status: 'implemented_contract',
      summary: 'Registered THRiLLZ businesses can request commercials, photography, campaigns & activations directly.',
      notes: 'Enquiries & dedicated business-interest requests capture thrillz_business_id / name and route into Studio CRM.',
    },
    {
      id: 'talent_sync',
      title: 'Cross-Platform Creator & Partner Linking',
      status: 'prepared_pending_shared_env',
      summary: 'Talent & equipment vendor records support optional thrillz_partner_id linkage.',
      notes: 'Awaits shared Supabase RLS read-policy inspection on thrillz.org partner/creator tables.',
    },
    {
      id: 'bookings_sync',
      title: 'THRiLLZ Bookings & Event Coverage Hook',
      status: 'requires_parent_repo_access',
      summary: 'Typed interface prepared for future event-filming & live coverage dispatch from thrillz.org bookings.',
      notes: 'Requires inspection of parent thrillz.org booking schema before live webhook wiring.',
    },
    {
      id: 'trail_integration',
      title: 'TRAIL Experience Footprint & Memory Sync',
      status: 'requires_parent_repo_access',
      summary: 'Typed contract for linking Studio-captured event recaps into verified TRAIL experience footprints and memory archives (EVERY THRILL LEAVES A TRAIL.).',
      notes: 'Requires parent thrillz.org repository API/table inspection.',
    },
    {
      id: 'notifications_sync',
      title: 'Unified Ecosystem Notification Bridge',
      status: 'prepared_pending_shared_env',
      summary: 'Cross-app notification envelope prepared alongside Studio internal alerts.',
      notes: 'Active internally in Studio; external push awaits shared email/notification worker config.',
    },
  ] as EcosystemHookDescriptor[],
};
