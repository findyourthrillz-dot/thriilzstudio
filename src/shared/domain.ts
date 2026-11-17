import type {
  CoverageMode,
  CurrencyCode,
  DivisionCityCoverage,
  DivisionSlug,
  EquipmentItem,
  RentalStatus,
  TalentPublicProfile,
  TalentRepresentationStatus,
  UserRole,
} from './types';

export type Permission =
  | 'dashboard:access'
  | 'client:enquiries'
  | 'client:projects'
  | 'client:approvals'
  | 'talent:profile'
  | 'talent:apply'
  | 'crew:assignments'
  | 'crew:call_sheets'
  | 'vendor:equipment'
  | 'vendor:rentals'
  | 'admin:console'
  | 'admin:crm'
  | 'admin:projects'
  | 'admin:production'
  | 'admin:talents'
  | 'admin:equipment'
  | 'admin:rentals'
  | 'admin:opportunities'
  | 'admin:content'
  | 'admin:finance'
  | 'admin:users'
  | 'admin:settings'
  | 'admin:audit';

export const DEFAULT_LAUNCH_CITY = 'Asaba';
export const DEFAULT_LAUNCH_STATE = 'Delta State';
export const DEFAULT_COUNTRY = 'Nigeria';

export const ESTABLISHED_LAUNCH_CITY_ORDER: Record<string, number> = {
  asaba: 1,
  warri: 2,
  abraka: 3,
  ughelli: 4,
};

export const SELF_REGISTRATION_ROLES: UserRole[] = [
  'client',
  'registered_talent',
  'independent_creative',
  'crew_member',
  'equipment_vendor',
];

export const ADMIN_CONSOLE_ROLES: UserRole[] = [
  'project_manager',
  'creative_director',
  'production_manager',
  'finance_officer',
  'studio_admin',
  'super_admin',
];

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  public_visitor: [],
  client: [
    'dashboard:access',
    'client:enquiries',
    'client:projects',
    'client:approvals',
  ],
  registered_talent: ['dashboard:access', 'talent:profile', 'talent:apply'],
  represented_talent: ['dashboard:access', 'talent:profile', 'talent:apply'],
  independent_creative: ['dashboard:access', 'talent:profile', 'talent:apply'],
  crew_member: ['dashboard:access', 'crew:assignments', 'crew:call_sheets'],
  equipment_vendor: ['dashboard:access', 'vendor:equipment', 'vendor:rentals'],
  project_manager: [
    'dashboard:access',
    'admin:console',
    'admin:crm',
    'admin:projects',
    'admin:production',
    'admin:opportunities',
  ],
  creative_director: [
    'dashboard:access',
    'admin:console',
    'admin:projects',
    'admin:talents',
    'admin:content',
    'admin:opportunities',
  ],
  production_manager: [
    'dashboard:access',
    'admin:console',
    'admin:projects',
    'admin:production',
    'admin:equipment',
    'admin:rentals',
    'admin:talents',
  ],
  finance_officer: [
    'dashboard:access',
    'admin:console',
    'admin:finance',
    'admin:rentals',
  ],
  studio_admin: [
    'dashboard:access',
    'admin:console',
    'admin:crm',
    'admin:projects',
    'admin:production',
    'admin:talents',
    'admin:equipment',
    'admin:rentals',
    'admin:opportunities',
    'admin:content',
    'admin:finance',
    'admin:audit',
  ],
  super_admin: [
    'dashboard:access',
    'admin:console',
    'admin:crm',
    'admin:projects',
    'admin:production',
    'admin:talents',
    'admin:equipment',
    'admin:rentals',
    'admin:opportunities',
    'admin:content',
    'admin:finance',
    'admin:users',
    'admin:settings',
    'admin:audit',
  ],
};

export function hasPermission(roles: UserRole[] | undefined, permission: Permission): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
}

export function canAccessAdminConsole(roles: UserRole[] | undefined): boolean {
  return hasPermission(roles, 'admin:console');
}

export function resolveLaunchCityPriority(city: string): number {
  const normalized = city.trim().toLowerCase();
  return ESTABLISHED_LAUNCH_CITY_ORDER[normalized] ?? 99;
}

export function matchesCityFilter(recordCity: string | undefined, filterCity: string): boolean {
  if (!filterCity || filterCity === 'all') return true;
  const normalizedRecord = (recordCity || '').trim().toLowerCase();
  const normalizedFilter = filterCity.trim().toLowerCase();
  if (normalizedFilter === 'other') {
    return !(normalizedRecord in ESTABLISHED_LAUNCH_CITY_ORDER);
  }
  return normalizedRecord.includes(normalizedFilter);
}

export interface DivisionAvailabilityResult {
  available: boolean;
  mode: CoverageMode;
  reason: string;
  matchingCount?: number;
}

export function evaluateDivisionCityAvailability(
  divisionSlug: DivisionSlug,
  city: string,
  coverageRules: DivisionCityCoverage[],
  talents: Pick<TalentPublicProfile, 'city' | 'verified'>[] = [],
  equipment: Pick<EquipmentItem, 'locationCity' | 'approvalStatus'>[] = []
): DivisionAvailabilityResult {
  const normalizedCity = city.trim().toLowerCase();
  const matchedRule = coverageRules.find(
    (rule) => rule.divisionSlug === divisionSlug && rule.city.trim().toLowerCase() === normalizedCity
  );

  // Talent availability is derived from actual verified talent locations
  if (divisionSlug === 'talent') {
    const cityTalents = talents.filter(
      (t) => t.verified && t.city.trim().toLowerCase().includes(normalizedCity)
    );
    if (matchedRule && !matchedRule.active && cityTalents.length === 0) {
      return {
        available: false,
        mode: matchedRule.mode,
        reason: matchedRule.notes,
        matchingCount: 0,
      };
    }
    if (cityTalents.length > 0) {
      return {
        available: true,
        mode: 'location_derived',
        reason: `${cityTalents.length} verified talent profile${cityTalents.length > 1 ? 's' : ''} active in ${city}.`,
        matchingCount: cityTalents.length,
      };
    }
    return {
      available: false,
      mode: 'location_derived',
      reason: `No verified talent stationed in ${city} yet; travel/dispatch from Asaba or Warri can be scoped.`,
      matchingCount: 0,
    };
  }

  // Equipment availability is derived from actual approved inventory locations
  if (divisionSlug === 'equipment') {
    const cityEquipment = equipment.filter(
      (e) => e.approvalStatus === 'approved' && e.locationCity.trim().toLowerCase().includes(normalizedCity)
    );
    if (cityEquipment.length > 0) {
      return {
        available: true,
        mode: 'location_derived',
        reason: `${cityEquipment.length} approved inventory kit${cityEquipment.length > 1 ? 's' : ''} stationed in ${city}.`,
        matchingCount: cityEquipment.length,
      };
    }
    return {
      available: false,
      mode: matchedRule?.mode || 'on_request',
      reason:
        matchedRule?.notes ||
        `No stationed inventory in ${city} yet; kit transport from Asaba or Warri is scheduled on request.`,
      matchingCount: 0,
    };
  }

  if (matchedRule) {
    return {
      available: matchedRule.active,
      mode: matchedRule.mode,
      reason: matchedRule.notes,
    };
  }

  return {
    available: false,
    mode: 'on_request',
    reason: `${city} is outside direct launch coverage and is scoped via Delta State operations dispatch.`,
  };
}

export function isValidNigerianOrIntlPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (/^0(70|80|81|90|91)\d{8}$/.test(cleaned)) {
    return true;
  }
  if (/^\+234[789]\d{9}$/.test(cleaned)) {
    return true;
  }
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    return true;
  }
  return false;
}

export function formatCurrency(amountMinor: number, currency: CurrencyCode = 'NGN'): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.round(amountMinor) : 0;
  const major = safeMinor / 100;
  const locales: Record<CurrencyCode, string> = {
    NGN: 'en-NG',
    USD: 'en-US',
    GBP: 'en-GB',
    EUR: 'en-IE',
  };
  return new Intl.NumberFormat(locales[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(major);
}

export function calculateRentalDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return 0;
  }
  const diffDays = Math.floor((end - start) / 86_400_000) + 1;
  return diffDays;
}

export function hasDateRangeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = new Date(`${startA}T00:00:00Z`).getTime();
  const a1 = new Date(`${endA}T00:00:00Z`).getTime();
  const b0 = new Date(`${startB}T00:00:00Z`).getTime();
  const b1 = new Date(`${endB}T00:00:00Z`).getTime();
  if ([a0, a1, b0, b1].some((t) => !Number.isFinite(t))) return false;
  return a0 <= b1 && b0 <= a1;
}

export interface RentalQuoteBreakdown {
  days: number;
  subtotalMinor: number;
  vatMinor: number;
  securityDepositMinor: number;
  totalPayableMinor: number;
}

export function calculateRentalQuote(
  dailyRateMinor: number,
  securityDepositMinor: number,
  startDate: string,
  endDate: string,
  vatRatePercent = 7.5
): RentalQuoteBreakdown | null {
  const days = calculateRentalDays(startDate, endDate);
  if (days <= 0) return null;
  const subtotalMinor = Math.round(dailyRateMinor) * days;
  const vatBasisPoints = Math.round(vatRatePercent * 100);
  const vatMinor = Math.round((subtotalMinor * vatBasisPoints) / 10_000);
  const deposit = Math.round(securityDepositMinor);
  return {
    days,
    subtotalMinor,
    vatMinor,
    securityDepositMinor: deposit,
    totalPayableMinor: subtotalMinor + vatMinor + deposit,
  };
}

export function canTransitionTalentStatus(
  current: TalentRepresentationStatus,
  next: TalentRepresentationStatus,
  actorRoles: UserRole[]
): boolean {
  if (current === next) return true;
  const canApprove =
    actorRoles.includes('studio_admin') ||
    actorRoles.includes('super_admin') ||
    actorRoles.includes('creative_director');
  if (!canApprove) return false;

  const validTransitions: Record<TalentRepresentationStatus, TalentRepresentationStatus[]> = {
    registered: ['verified', 'independent'],
    independent: ['verified'],
    verified: ['represented', 'independent'],
    represented: ['verified', 'independent'],
  };
  return validTransitions[current].includes(next);
}

const RENTAL_TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  enquiry: ['pending_approval', 'cancelled'],
  pending_approval: ['quotation', 'cancelled'],
  quotation: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['confirmed', 'cancelled'],
  confirmed: ['checked_out', 'cancelled'],
  checked_out: ['returned'],
  returned: ['completed'],
  completed: [],
  cancelled: [],
};

export function canTransitionRentalStatus(
  current: RentalStatus,
  next: RentalStatus,
  actorRoles: UserRole[]
): boolean {
  if (!RENTAL_TRANSITIONS[current].includes(next)) return false;
  if (next === 'cancelled') {
    return (
      hasPermission(actorRoles, 'admin:rentals') ||
      hasPermission(actorRoles, 'vendor:rentals')
    );
  }
  return (
    hasPermission(actorRoles, 'admin:rentals') ||
    hasPermission(actorRoles, 'admin:finance')
  );
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function getRoleDisplayLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    public_visitor: 'Visitor',
    client: 'Client',
    registered_talent: 'Registered Talent',
    represented_talent: 'Represented Talent',
    independent_creative: 'Independent Creative',
    crew_member: 'Production Crew',
    equipment_vendor: 'Equipment Partner',
    project_manager: 'Project Manager',
    creative_director: 'Creative Director',
    production_manager: 'Production Manager',
    finance_officer: 'Finance Officer',
    studio_admin: 'Studio Administrator',
    super_admin: 'Super Administrator',
  };
  return labels[role] || role;
}
