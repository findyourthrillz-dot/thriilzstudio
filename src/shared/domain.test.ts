import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRentalQuote,
  canAccessAdminConsole,
  canTransitionRentalStatus,
  canTransitionTalentStatus,
  DEFAULT_LAUNCH_CITY,
  DEFAULT_LAUNCH_STATE,
  evaluateDivisionCityAvailability,
  formatCurrency,
  hasDateRangeOverlap,
  hasPermission,
  isValidNigerianOrIntlPhone,
  matchesCityFilter,
  resolveLaunchCityPriority,
  SELF_REGISTRATION_ROLES,
} from './domain';
import type { DivisionCityCoverage } from './types';

test('RBAC prevents privilege escalation for clients and talents', () => {
  assert.equal(canAccessAdminConsole(['client']), false);
  assert.equal(canAccessAdminConsole(['registered_talent']), false);
  assert.equal(canAccessAdminConsole(['studio_admin']), true);
  assert.equal(hasPermission(['client'], 'admin:finance'), false);
  assert.equal(hasPermission(['finance_officer'], 'admin:finance'), true);
  assert.equal(SELF_REGISTRATION_ROLES.includes('studio_admin'), false);
  assert.equal(SELF_REGISTRATION_ROLES.includes('super_admin'), false);
});

test('Phone validation supports Nigerian local, +234, and international formats', () => {
  assert.equal(isValidNigerianOrIntlPhone('08031234567'), true);
  assert.equal(isValidNigerianOrIntlPhone('+234 803 123 4567'), true);
  assert.equal(isValidNigerianOrIntlPhone('+44 7700 900077'), true);
  assert.equal(isValidNigerianOrIntlPhone('12345'), false);
});

test('Decimal-safe NGN currency & rental quotation math avoids floating-point drift', () => {
  const quote = calculateRentalQuote(25_000_00, 100_000_00, '2026-12-01', '2026-12-03', 7.5);
  assert.ok(quote);
  assert.equal(quote.days, 3);
  assert.equal(quote.subtotalMinor, 75_000_00);
  assert.equal(quote.vatMinor, 5_625_00);
  assert.equal(quote.totalPayableMinor, 180_625_00);
  assert.ok(formatCurrency(75_000_00, 'NGN').includes('75,000'));
});

test('Equipment availability overlap detection blocks conflicting dates', () => {
  assert.equal(
    hasDateRangeOverlap('2026-12-05', '2026-12-08', '2026-12-07', '2026-12-10'),
    true
  );
  assert.equal(
    hasDateRangeOverlap('2026-12-05', '2026-12-08', '2026-12-08', '2026-12-10'),
    true
  );
  assert.equal(
    hasDateRangeOverlap('2026-12-05', '2026-12-08', '2026-12-09', '2026-12-12'),
    false
  );
});

test('Talent representation requires admin approval and cannot self-promote', () => {
  assert.equal(canTransitionTalentStatus('registered', 'represented', ['registered_talent']), false);
  assert.equal(canTransitionTalentStatus('registered', 'represented', ['studio_admin']), false);
  assert.equal(canTransitionTalentStatus('registered', 'verified', ['studio_admin']), true);
  assert.equal(canTransitionTalentStatus('verified', 'represented', ['studio_admin']), true);
});

test('Rental workflow enforces sequential state progression and blocks auto-confirm', () => {
  assert.equal(canTransitionRentalStatus('enquiry', 'confirmed', ['studio_admin']), false);
  assert.equal(canTransitionRentalStatus('pending_approval', 'quotation', ['studio_admin']), true);
  assert.equal(canTransitionRentalStatus('awaiting_payment', 'confirmed', ['client']), false);
  assert.equal(canTransitionRentalStatus('awaiting_payment', 'confirmed', ['finance_officer']), true);
});

test('Delta State launch-city priority & defaults centre Asaba, Warri, Abraka, Ughelli', () => {
  assert.equal(DEFAULT_LAUNCH_CITY, 'Asaba');
  assert.equal(DEFAULT_LAUNCH_STATE, 'Delta State');
  assert.equal(resolveLaunchCityPriority('Asaba'), 1);
  assert.equal(resolveLaunchCityPriority('Warri'), 2);
  assert.equal(resolveLaunchCityPriority('Abraka'), 3);
  assert.equal(resolveLaunchCityPriority('Ughelli'), 4);
  assert.equal(resolveLaunchCityPriority('Lagos'), 99);
  assert.equal(matchesCityFilter('Asaba, Delta State', 'Asaba'), true);
  assert.equal(matchesCityFilter('Accra / Lagos', 'other'), true);
  assert.equal(matchesCityFilter('Warri', 'other'), false);
});

test('Configurable division coverage derives talent and equipment availability from real locations', () => {
  const rules: DivisionCityCoverage[] = [
    {
      id: 'cov-prod-asaba',
      divisionSlug: 'production',
      city: 'Asaba',
      active: true,
      mode: 'full_unit',
      notes: 'Active in Asaba',
    },
    {
      id: 'cov-prod-ughelli',
      divisionSlug: 'production',
      city: 'Ughelli',
      active: false,
      mode: 'on_request',
      notes: 'Scoped on request',
    },
  ];
  const prodAsaba = evaluateDivisionCityAvailability('production', 'Asaba', rules);
  const prodUghelli = evaluateDivisionCityAvailability('production', 'Ughelli', rules);
  assert.equal(prodAsaba.available, true);
  assert.equal(prodUghelli.available, false);

  const equipWarri = evaluateDivisionCityAvailability(
    'equipment',
    'Warri',
    rules,
    [],
    [{ locationCity: 'Warri', approvalStatus: 'approved' }]
  );
  const equipAbraka = evaluateDivisionCityAvailability(
    'equipment',
    'Abraka',
    rules,
    [],
    [{ locationCity: 'Warri', approvalStatus: 'approved' }]
  );
  assert.equal(equipWarri.available, true);
  assert.equal(equipWarri.matchingCount, 1);
  assert.equal(equipAbraka.available, false);

  const talentAsaba = evaluateDivisionCityAvailability(
    'talent',
    'Asaba',
    rules,
    [
      { city: 'Asaba', verified: true },
      { city: 'Abraka', verified: false },
    ],
    []
  );
  const talentAbraka = evaluateDivisionCityAvailability(
    'talent',
    'Abraka',
    rules,
    [{ city: 'Abraka', verified: false }],
    []
  );
  assert.equal(talentAsaba.available, true);
  assert.equal(talentAbraka.available, false);
});
