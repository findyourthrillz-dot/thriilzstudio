import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOnboardedStudioUser,
  extractBearerToken,
  resolveOrLinkStudioUser,
  validateAssignableStudioRoles,
  type SupabaseVerifiedIdentity,
} from './authResolution';
import type { StoredUser } from './store';

test('extractBearerToken parses valid Bearer headers and rejects missing/malformed tokens', () => {
  assert.equal(extractBearerToken('Bearer eyJhbGciOiJIUzI1NiJ9.abc.def'), 'eyJhbGciOiJIUzI1NiJ9.abc.def');
  assert.equal(extractBearerToken('bearer my-token-123'), 'my-token-123');
  assert.equal(extractBearerToken(undefined), null);
  assert.equal(extractBearerToken(''), null);
  assert.equal(extractBearerToken('Basic dXNlcjpwYXNz'), null);
  assert.equal(extractBearerToken('Bearer '), null);
  assert.equal(extractBearerToken('Bearer token with spaces'), null);
});

test('resolveOrLinkStudioUser matches existing authUserId and blocks suspended users', () => {
  const users: StoredUser[] = [
    {
      id: 'supa-uuid-1',
      authUserId: 'supa-uuid-1',
      email: 'client@delta.ng',
      fullName: 'Active Client',
      phone: '+2348031234567',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      roles: ['client'],
      status: 'active',
      createdAt: '2026-11-17T00:00:00Z',
    },
    {
      id: 'supa-uuid-2',
      authUserId: 'supa-uuid-2',
      email: 'suspended@delta.ng',
      fullName: 'Suspended User',
      phone: '+2348031234568',
      city: 'Warri',
      state: 'Delta State',
      country: 'Nigeria',
      roles: ['registered_talent'],
      status: 'suspended',
      createdAt: '2026-11-17T00:00:00Z',
    },
  ];

  const okRes = resolveOrLinkStudioUser(
    { id: 'supa-uuid-1', email: 'client@delta.ng', emailConfirmed: true },
    users
  );
  assert.equal(okRes.status, 'matched');
  if (okRes.status === 'matched') {
    assert.deepEqual(okRes.user.roles, ['client']);
  }

  const suspRes = resolveOrLinkStudioUser(
    { id: 'supa-uuid-2', email: 'suspended@delta.ng', emailConfirmed: true },
    users
  );
  assert.equal(suspRes.status, 'suspended');
  if (suspRes.status === 'suspended') {
    assert.equal(suspRes.httpStatus, 403);
  }
});

test('resolveOrLinkStudioUser enforces email-verified linking and prevents hijacking of seed or bound accounts', () => {
  const users: StoredUser[] = [
    {
      id: 'usr-seed-admin',
      email: 'admin@studio.thrillz.org',
      fullName: 'Seed Admin',
      phone: '+2348030001001',
      city: 'Asaba',
      country: 'Nigeria',
      roles: ['super_admin'],
      status: 'active',
      isSeedDemo: true,
      createdAt: '2026-11-17T00:00:00Z',
    },
    {
      id: 'usr-legacy-real',
      email: 'producer@asabacreative.ng',
      fullName: 'Pre-Migration Producer',
      phone: '+2348035550101',
      city: 'Asaba',
      country: 'Nigeria',
      roles: ['client'],
      status: 'active',
      createdAt: '2026-11-17T00:00:00Z',
    },
    {
      id: 'usr-bound-real',
      authUserId: 'original-supa-id',
      email: 'bound@warri.ng',
      fullName: 'Bound Member',
      phone: '+2348035550202',
      city: 'Warri',
      country: 'Nigeria',
      roles: ['crew_member'],
      status: 'active',
      createdAt: '2026-11-17T00:00:00Z',
    },
  ];

  // Seed placeholder account MUST NOT be auto-claimed by email signup
  const seedAttempt = resolveOrLinkStudioUser(
    { id: 'attacker-supa-id', email: 'admin@studio.thrillz.org', emailConfirmed: true },
    users
  );
  assert.equal(seedAttempt.status, 'not_found');

  // Unverified Supabase email MUST NOT claim pre-existing real Studio profile
  const unverifiedAttempt = resolveOrLinkStudioUser(
    { id: 'real-supa-id', email: 'producer@asabacreative.ng', emailConfirmed: false },
    users
  );
  assert.equal(unverifiedAttempt.status, 'unverified_link_blocked');

  // Already-bound account MUST block hijacking from a different auth.uid()
  const hijackAttempt = resolveOrLinkStudioUser(
    { id: 'different-supa-id', email: 'bound@warri.ng', emailConfirmed: true },
    users
  );
  assert.equal(hijackAttempt.status, 'conflict');

  // Verified email on unlinked real profile succeeds and preserves roles/data
  const verifiedLink = resolveOrLinkStudioUser(
    {
      id: 'real-supa-id',
      email: 'producer@asabacreative.ng',
      emailConfirmed: true,
      emailConfirmedAt: '2026-11-17T12:00:00Z',
    },
    users
  );
  assert.equal(verifiedLink.status, 'linked');
  if (verifiedLink.status === 'linked') {
    assert.equal(verifiedLink.user.authUserId, 'real-supa-id');
    assert.equal(verifiedLink.user.thrillzUserId, 'real-supa-id');
    assert.deepEqual(verifiedLink.user.roles, ['client']);
  }
});

test('buildOnboardedStudioUser isolates THRiLLZ accounts from privileged Studio roles and prevents duplicate onboarding', () => {
  const thrillzIdentity: SupabaseVerifiedIdentity = {
    id: 'thz-auth-uuid-999',
    email: 'member@thrillz.org',
    emailConfirmed: true,
    emailConfirmedAt: '2026-11-17T12:00:00Z',
  };

  // Attempted privilege escalation during onboarding MUST fail with 403
  for (const privilegedRole of [
    'super_admin',
    'studio_admin',
    'production_manager',
    'project_manager',
    'finance_officer',
    'represented_talent',
  ]) {
    const escalated = buildOnboardedStudioUser(
      thrillzIdentity,
      {
        fullName: 'THRiLLZ Member',
        phone: '+2348039998888',
        accountType: privilegedRole,
      },
      []
    );
    assert.equal(escalated.ok, false);
    if (!escalated.ok) {
      assert.equal(escalated.httpStatus, 403);
    }
  }

  // Valid self-onboarding defaults/restricts cleanly to SELF_REGISTRATION_ROLES
  const validClient = buildOnboardedStudioUser(
    thrillzIdentity,
    {
      fullName: 'THRiLLZ Partner',
      phone: '08031234567',
      city: 'Asaba',
      accountType: 'client',
    },
    []
  );
  assert.equal(validClient.ok, true);
  if (validClient.ok) {
    assert.equal(validClient.user.id, 'thz-auth-uuid-999');
    assert.equal(validClient.user.authUserId, 'thz-auth-uuid-999');
    assert.deepEqual(validClient.user.roles, ['client']);
    assert.equal(validClient.talentDraft, null);

    // Duplicate onboarding rejected with 409
    const duplicate = buildOnboardedStudioUser(
      thrillzIdentity,
      { fullName: 'THRiLLZ Partner', phone: '08031234567', accountType: 'client' },
      [validClient.user]
    );
    assert.equal(duplicate.ok, false);
    if (!duplicate.ok) {
      assert.equal(duplicate.httpStatus, 409);
    }
  }

  // Talent applicant creates strictly unverified talent draft
  const talentSignup = buildOnboardedStudioUser(
    { id: 'thz-talent-uuid-1', email: 'talent@abraka.ng', emailConfirmed: true },
    {
      fullName: 'Abraka Performer',
      phone: '+2348091112222',
      city: 'Abraka',
      accountType: 'registered_talent',
      talentCategory: 'Screen Actor',
    },
    []
  );
  assert.equal(talentSignup.ok, true);
  if (talentSignup.ok) {
    assert.ok(talentSignup.talentDraft);
    assert.equal(talentSignup.talentDraft?.verified, false);
    assert.equal(talentSignup.talentDraft?.representationStatus, 'registered');
  }
});

test('validateAssignableStudioRoles rejects public_visitor and invalid role names', () => {
  assert.equal(validateAssignableStudioRoles([]), null);
  assert.equal(validateAssignableStudioRoles(['public_visitor']), null);
  assert.equal(validateAssignableStudioRoles(['client', 'not_a_real_role']), null);
  assert.deepEqual(
    validateAssignableStudioRoles(['studio_admin', 'project_manager', 'studio_admin']),
    ['studio_admin', 'project_manager']
  );
});
