import crypto from 'node:crypto';
import {
  DEFAULT_LAUNCH_CITY,
  DEFAULT_LAUNCH_STATE,
  isValidNigerianOrIntlPhone,
  SELF_REGISTRATION_ROLES,
} from '../src/shared/domain';
import type {
  TalentPrivateRecord,
  TalentRepresentationStatus,
  UserRole,
} from '../src/shared/types';
import type { StoredUser } from './store';

export interface SupabaseVerifiedIdentity {
  id: string;
  email: string;
  emailConfirmed: boolean;
  emailConfirmedAt?: string;
  userMetadata?: Record<string, unknown>;
}

export const ALL_ASSIGNABLE_STUDIO_ROLES: UserRole[] = [
  'client',
  'registered_talent',
  'represented_talent',
  'independent_creative',
  'crew_member',
  'equipment_vendor',
  'project_manager',
  'creative_director',
  'production_manager',
  'finance_officer',
  'studio_admin',
  'super_admin',
];

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    return null;
  }
  const match = authorizationHeader.trim().match(/^Bearer\s+([^\s]+)$/i);
  if (!match || !match[1]) {
    return null;
  }
  return match[1];
}

export type ResolveStudioUserResult =
  | { status: 'matched' | 'linked'; user: StoredUser; updated: boolean }
  | { status: 'not_found' }
  | { status: 'suspended' | 'unverified_link_blocked' | 'conflict'; error: string; httpStatus: 403 | 409 };

/**
 * Resolves an authenticated Supabase user (`auth.uid()`) to an existing Studio
 * user profile, or safely links a pre-existing unlinked non-seed Studio account
 * only after verified email confirmation. Never self-elevates privileges.
 */
export function resolveOrLinkStudioUser(
  identity: SupabaseVerifiedIdentity,
  users: StoredUser[]
): ResolveStudioUserResult {
  const normalizedEmail = identity.email.trim().toLowerCase();

  // 1. Direct identity match on Supabase auth_user_id (or matching UUID id)
  const byAuthId = users.find(
    (u) => u.authUserId === identity.id || u.id === identity.id
  );
  if (byAuthId) {
    if (byAuthId.status !== 'active') {
      return {
        status: 'suspended',
        error: 'Account is suspended. Contact studio administration.',
        httpStatus: 403,
      };
    }

    let updated = false;
    if (byAuthId.authUserId !== identity.id) {
      byAuthId.authUserId = identity.id;
      updated = true;
    }
    if (!byAuthId.thrillzUserId) {
      byAuthId.thrillzUserId = identity.id;
      updated = true;
    }
    if (identity.emailConfirmedAt && byAuthId.emailVerifiedAt !== identity.emailConfirmedAt) {
      byAuthId.emailVerifiedAt = identity.emailConfirmedAt;
      updated = true;
    }
    if (normalizedEmail && byAuthId.email.toLowerCase() !== normalizedEmail) {
      byAuthId.email = normalizedEmail;
      updated = true;
    }
    return { status: 'matched', user: byAuthId, updated };
  }

  // 2. Safe email-based linking for real pre-existing Studio records only
  //    Seed placeholder accounts (`isSeedDemo: true`) are NEVER auto-claimed by email
  //    to prevent self-signup hijacking of sandbox privileged accounts.
  const byEmail = users.find(
    (u) => !u.isSeedDemo && u.email.trim().toLowerCase() === normalizedEmail
  );
  if (!byEmail) {
    return { status: 'not_found' };
  }

  if (byEmail.authUserId && byEmail.authUserId !== identity.id) {
    return {
      status: 'conflict',
      error: 'This Studio email is already linked to a different Supabase account.',
      httpStatus: 409,
    };
  }

  if (!identity.emailConfirmed) {
    return {
      status: 'unverified_link_blocked',
      error: 'Verify your email address before linking your existing Studio profile.',
      httpStatus: 403,
    };
  }

  if (byEmail.status !== 'active') {
    return {
      status: 'suspended',
      error: 'Account is suspended. Contact studio administration.',
      httpStatus: 403,
    };
  }

  byEmail.authUserId = identity.id;
  if (!byEmail.thrillzUserId) {
    byEmail.thrillzUserId = identity.id;
  }
  byEmail.emailVerifiedAt = identity.emailConfirmedAt || new Date().toISOString();

  return { status: 'linked', user: byEmail, updated: true };
}

export interface OnboardingInput {
  fullName?: unknown;
  phone?: unknown;
  city?: unknown;
  state?: unknown;
  country?: unknown;
  organisationName?: unknown;
  accountType?: unknown;
  talentCategory?: unknown;
}

export type BuildOnboardedUserResult =
  | {
      ok: true;
      user: StoredUser;
      talentDraft: TalentPrivateRecord | null;
      role: UserRole;
    }
  | {
      ok: false;
      httpStatus: 400 | 403 | 409;
      error: string;
    };

function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Validates and builds a new Studio profile for an authenticated Supabase user.
 * Enforces Studio role separation: any existing thrillz.org user or new Studio
 * signup can only self-onboard into SELF_REGISTRATION_ROLES (default: 'client').
 */
export function buildOnboardedStudioUser(
  identity: SupabaseVerifiedIdentity,
  rawPayload: OnboardingInput,
  existingUsers: StoredUser[],
  existingTalentSlugs: Set<string> = new Set()
): BuildOnboardedUserResult {
  if (
    existingUsers.some(
      (u) => u.authUserId === identity.id || u.id === identity.id
    )
  ) {
    return {
      ok: false,
      httpStatus: 409,
      error: 'A Studio profile is already linked to this Supabase identity.',
    };
  }

  const metaOnboarding =
    identity.userMetadata &&
    typeof identity.userMetadata.studio_onboarding === 'object' &&
    identity.userMetadata.studio_onboarding !== null
      ? (identity.userMetadata.studio_onboarding as Record<string, unknown>)
      : {};

  const requestedRoleRaw = rawPayload.accountType ?? metaOnboarding.accountType ?? 'client';
  if (
    typeof requestedRoleRaw !== 'string' ||
    !SELF_REGISTRATION_ROLES.includes(requestedRoleRaw as UserRole)
  ) {
    return {
      ok: false,
      httpStatus: 403,
      error:
        'Invalid or privileged account type requested. Studio self-onboarding is restricted to public roles.',
    };
  }
  const role = requestedRoleRaw as UserRole;

  const candidateName =
    (typeof rawPayload.fullName === 'string' && rawPayload.fullName.trim()) ||
    (typeof metaOnboarding.fullName === 'string' && metaOnboarding.fullName.trim()) ||
    (typeof identity.userMetadata?.full_name === 'string' && identity.userMetadata.full_name.trim()) ||
    '';

  const candidatePhone =
    (typeof rawPayload.phone === 'string' && rawPayload.phone.trim()) ||
    (typeof metaOnboarding.phone === 'string' && metaOnboarding.phone.trim()) ||
    '';

  if (candidateName.length < 2 || !isValidNigerianOrIntlPhone(candidatePhone)) {
    return {
      ok: false,
      httpStatus: 400,
      error: 'Full name and a valid Nigerian or international phone number are required.',
    };
  }

  const resolvedCity =
    (typeof rawPayload.city === 'string' && rawPayload.city.trim()) ||
    (typeof metaOnboarding.city === 'string' && metaOnboarding.city.trim()) ||
    DEFAULT_LAUNCH_CITY;

  const resolvedState =
    (typeof rawPayload.state === 'string' && rawPayload.state.trim()) ||
    (typeof metaOnboarding.state === 'string' && metaOnboarding.state.trim()) ||
    DEFAULT_LAUNCH_STATE;

  const resolvedCountry =
    (typeof rawPayload.country === 'string' && rawPayload.country.trim()) ||
    (typeof metaOnboarding.country === 'string' && metaOnboarding.country.trim()) ||
    'Nigeria';

  const orgRaw = rawPayload.organisationName ?? metaOnboarding.organisationName;
  const resolvedOrg = typeof orgRaw === 'string' && orgRaw.trim() ? orgRaw.trim() : undefined;

  const now = new Date().toISOString();
  const normalizedEmail = identity.email.trim().toLowerCase();

  const newUser: StoredUser = {
    id: identity.id,
    authUserId: identity.id,
    email: normalizedEmail,
    fullName: candidateName,
    phone: candidatePhone,
    city: resolvedCity,
    state: resolvedState,
    country: resolvedCountry,
    organisationName: resolvedOrg,
    thrillzUserId: identity.id,
    emailVerifiedAt: identity.emailConfirmedAt,
    roles: [role],
    status: 'active',
    createdAt: now,
  };

  let talentDraft: TalentPrivateRecord | null = null;
  if (role === 'registered_talent' || role === 'independent_creative') {
    const repStatus: TalentRepresentationStatus =
      role === 'independent_creative' ? 'independent' : 'registered';
    const baseSlug = slugifyName(newUser.fullName) || newUser.id.slice(0, 8);
    const slug = existingTalentSlugs.has(baseSlug)
      ? `${baseSlug}-${newUser.id.slice(-4)}`
      : baseSlug;

    const rawCat = rawPayload.talentCategory ?? metaOnboarding.talentCategory;
    const category =
      typeof rawCat === 'string' && rawCat.trim() ? rawCat.trim() : 'Creative Professional';

    talentDraft = {
      id: `tal-${crypto.randomUUID().slice(0, 8)}`,
      slug,
      userId: newUser.id,
      displayName: newUser.fullName,
      category,
      representationStatus: repStatus,
      verified: false,
      city: newUser.city,
      state: newUser.state,
      country: newUser.country,
      bio: 'Profile registered. Complete portfolio highlights and submit for studio verification.',
      skills: [],
      experienceYears: 1,
      availabilityStatus: 'available',
      portfolioHighlights: [],
      socialLinks: [],
      featured: false,
      email: newUser.email,
      phone: newUser.phone,
      currency: 'NGN',
      agreementSigned: false,
    };
  }

  return { ok: true, user: newUser, talentDraft, role };
}

export function validateAssignableStudioRoles(rawRoles: unknown): UserRole[] | null {
  if (!Array.isArray(rawRoles) || rawRoles.length === 0) {
    return null;
  }
  const normalized: UserRole[] = [];
  for (const item of rawRoles) {
    if (typeof item !== 'string' || !ALL_ASSIGNABLE_STUDIO_ROLES.includes(item as UserRole)) {
      return null;
    }
    if (!normalized.includes(item as UserRole)) {
      normalized.push(item as UserRole);
    }
  }
  return normalized.length > 0 ? normalized : null;
}
