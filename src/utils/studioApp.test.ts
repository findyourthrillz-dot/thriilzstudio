import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterStudioEquipment,
  filterStudioPortfolio,
  filterStudioTalent,
  formatShortlistBriefSummary,
  getCityAssetSummary,
  isItemSaved,
  matchesStudioQuery,
  parseSavedItems,
  toggleSavedItem,
  type SavedStudioItem,
} from './studioApp';
import type {
  DivisionCityCoverage,
  EquipmentItem,
  OpportunityRecord,
  PortfolioProject,
  TalentPublicProfile,
} from '../shared/types';

const SAMPLE_PORTFOLIO: PortfolioProject[] = [
  {
    id: 'pf-1',
    slug: 'horizon-asaba',
    title: 'Horizon Over the Niger',
    category: 'Commercials',
    divisionSlug: 'production',
    clientName: 'Delta Crest',
    year: 2026,
    location: 'Asaba, Delta State',
    summary: 'Flagship commercial filmed at Asaba waterfront.',
    challenge: 'Rain season schedule',
    execution: 'ALEXA Mini LF unit',
    outcomeMetrics: ['90s Commercial', 'Vertical Reels'],
    credits: [{ role: 'Director', name: 'Ejiro Okoh' }],
    coverImage: '/img/1.jpg',
    featured: true,
    published: true,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'pf-2',
    slug: 'warri-monolith',
    title: 'Monolith Sessions',
    category: 'Video Projects',
    divisionSlug: 'production',
    clientName: 'South-South Sound',
    year: 2026,
    location: 'Warri, Delta State',
    summary: 'Live acoustic harbour film.',
    challenge: 'Tidal acoustics',
    execution: 'Multi-cam sound rig',
    outcomeMetrics: ['Music Film'],
    credits: [{ role: 'Director', name: 'Ejiro Okoh' }],
    coverImage: '/img/2.jpg',
    featured: true,
    published: true,
    createdAt: '2026-10-02T00:00:00.000Z',
  },
];

const SAMPLE_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'eq-1',
    slug: 'alexa-mini-lf',
    name: 'ARRI ALEXA Mini LF Kit',
    category: 'Cameras',
    ownershipType: 'studio_owned',
    ownerName: 'THRiLLZ Studio',
    approvalStatus: 'approved',
    condition: 'mint',
    locationCity: 'Asaba',
    dailyRateMinor: 12000000,
    currency: 'NGN',
    securityDepositMinor: 50000000,
    description: 'Full-frame cinema camera package staged in Asaba.',
    specs: ['4.5K Open Gate', 'LPL Mount'],
    imageUrl: '/img/eq1.jpg',
    confirmedBookings: [],
    maintenanceWindows: [],
  },
  {
    id: 'eq-2',
    slug: 'aputure-cs15',
    name: 'Aputure Electro Storm CS15',
    category: 'Lighting',
    ownershipType: 'partner_vendor',
    ownerName: 'Warri Grip',
    approvalStatus: 'approved',
    condition: 'good',
    locationCity: 'Warri',
    dailyRateMinor: 4500000,
    currency: 'NGN',
    securityDepositMinor: 15000000,
    description: 'High-output RGBWW fixture in Warri.',
    specs: ['1500W Output'],
    imageUrl: '/img/eq2.jpg',
    confirmedBookings: [],
    maintenanceWindows: [],
  },
];

const SAMPLE_TALENT: TalentPublicProfile[] = [
  {
    id: 'tal-1',
    slug: 'ejiro-okoh',
    userId: 'u-1',
    displayName: 'Ejiro Okoh',
    category: 'Director',
    skills: ['Commercial Directing', 'Narrative'],
    city: 'Asaba',
    state: 'Delta State',
    country: 'Nigeria',
    bio: 'Commercial director based in Asaba.',
    portraitUrl: '/img/t1.jpg',
    portfolioHighlights: [],
    socialLinks: [],
    representationStatus: 'represented',
    availabilityStatus: 'available',
    verified: true,
    featured: true,
    experienceYears: 8,
  },
  {
    id: 'tal-2',
    slug: 'efeosa-ighodaro',
    userId: 'u-2',
    displayName: 'Efeosa Ighodaro',
    category: 'Sound Designer',
    skills: ['Spatial Audio', 'Scoring'],
    city: 'Ughelli',
    state: 'Delta State',
    country: 'Nigeria',
    bio: 'Location sound and score designer.',
    portraitUrl: '/img/t2.jpg',
    portfolioHighlights: [],
    socialLinks: [],
    representationStatus: 'verified',
    availabilityStatus: 'available',
    verified: true,
    featured: false,
    experienceYears: 6,
  },
];

const SAMPLE_OPPS: OpportunityRecord[] = [
  {
    id: 'opp-1',
    reference: 'OPP-01',
    title: 'Steadicam Operator',
    category: 'Crew Call',
    divisionSlug: 'production',
    location: 'Warri, Delta State',
    shootDates: '2026-12-10',
    compensationLabel: '₦180,000/day',
    description: 'Night shoot unit in Warri.',
    requirements: ['Steadicam rig'],
    status: 'open',
    applicationCount: 0,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
];

const SAMPLE_COVERAGE: DivisionCityCoverage[] = [
  { id: 'cov-1', divisionSlug: 'production', city: 'Asaba', active: true, mode: 'full_unit', notes: 'Active' },
  { id: 'cov-2', divisionSlug: 'creative-strategy', city: 'Asaba', active: true, mode: 'full_unit', notes: 'Active' },
  { id: 'cov-3', divisionSlug: 'production', city: 'Warri', active: true, mode: 'full_unit', notes: 'Active' },
];

test('matchesStudioQuery performs multi-token case-insensitive matching', () => {
  assert.equal(matchesStudioQuery('', ['Anything']), true);
  assert.equal(matchesStudioQuery('asaba commercial', ['Horizon', 'Commercials', 'Asaba, Delta State']), true);
  assert.equal(matchesStudioQuery('asaba lighting', ['Horizon', 'Commercials', 'Asaba, Delta State']), false);
});

test('city and query filters scope portfolio, equipment, and talent accurately', () => {
  assert.equal(filterStudioPortfolio(SAMPLE_PORTFOLIO, { city: 'All Delta', query: '' }).length, 2);
  assert.equal(filterStudioPortfolio(SAMPLE_PORTFOLIO, { city: 'Asaba', query: '' }).length, 1);
  assert.equal(filterStudioEquipment(SAMPLE_EQUIPMENT, { city: 'Warri', query: 'aputure' }).length, 1);
  assert.equal(filterStudioEquipment(SAMPLE_EQUIPMENT, { city: 'Asaba', query: 'aputure' }).length, 0);
  assert.equal(filterStudioTalent(SAMPLE_TALENT, { city: 'Ughelli', query: 'audio' }).length, 1);
});

test('getCityAssetSummary calculates real counts per Delta city', () => {
  const asaba = getCityAssetSummary('Asaba', {
    portfolio: SAMPLE_PORTFOLIO,
    equipment: SAMPLE_EQUIPMENT,
    talent: SAMPLE_TALENT,
    opportunities: SAMPLE_OPPS,
    coverage: SAMPLE_COVERAGE,
  });
  assert.equal(asaba.portfolioCount, 1);
  assert.equal(asaba.equipmentCount, 1);
  assert.equal(asaba.talentCount, 1);
  assert.equal(asaba.opportunityCount, 0);
  assert.equal(asaba.activeDivisionsCount, 2);
  assert.equal(asaba.totalAssets, 3);
});

test('toggleSavedItem, parseSavedItems, and formatShortlistBriefSummary manage shortlist cleanly', () => {
  const candidate = {
    kind: 'equipment' as const,
    id: 'eq-1',
    slug: 'alexa-mini-lf',
    title: 'ARRI ALEXA Mini LF Kit',
    subtitle: 'Cameras · Asaba',
    route: '/equipment/alexa-mini-lf',
  };

  let list: SavedStudioItem[] = [];
  list = toggleSavedItem(list, candidate, '2026-11-26T10:00:00.000Z');
  assert.equal(list.length, 1);
  assert.equal(isItemSaved(list, 'equipment', 'eq-1'), true);

  const parsed = parseSavedItems(JSON.stringify(list));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'ARRI ALEXA Mini LF Kit');

  const summary = formatShortlistBriefSummary(list);
  assert.match(summary, /ARRI ALEXA Mini LF Kit/);

  list = toggleSavedItem(list, candidate, '2026-11-26T10:01:00.000Z');
  assert.equal(list.length, 0);
  assert.equal(isItemSaved(list, 'equipment', 'eq-1'), false);
  assert.deepEqual(parseSavedItems('invalid-json{'), []);
});
