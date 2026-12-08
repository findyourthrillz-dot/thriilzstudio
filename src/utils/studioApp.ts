import type {
  DivisionCityCoverage,
  EquipmentItem,
  OpportunityRecord,
  PortfolioProject,
  TalentPublicProfile,
} from '../shared/types';
import { matchesCityFilter } from '../shared/domain';

export type AppCityFilter = 'All Delta' | 'Asaba' | 'Warri' | 'Abraka' | 'Ughelli' | string;

export type AppModuleTab =
  | 'all'
  | 'portfolio'
  | 'equipment'
  | 'talent'
  | 'divisions'
  | 'opportunities';

export type SavedItemKind = 'portfolio' | 'equipment' | 'talent';

export interface SavedStudioItem {
  kind: SavedItemKind;
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  route: string;
  savedAt: string;
}

export interface StudioFilterOptions {
  city: AppCityFilter;
  query: string;
}

export interface CityAssetSummary {
  city: string;
  portfolioCount: number;
  equipmentCount: number;
  talentCount: number;
  opportunityCount: number;
  activeDivisionsCount: number;
  totalAssets: number;
}

export function normalizeQuery(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

export function matchesStudioQuery(query: string, fields: Array<string | undefined | null>): boolean {
  const tokens = normalizeQuery(query);
  if (tokens.length === 0) return true;
  const haystack = fields
    .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
    .join(' ')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function matchesAppCity(locationOrCity: string, city: AppCityFilter): boolean {
  if (!city || city === 'All Delta' || city === 'All Cities') return true;
  return matchesCityFilter(locationOrCity, city);
}

export function filterStudioPortfolio(
  items: PortfolioProject[],
  options: StudioFilterOptions
): PortfolioProject[] {
  return items.filter(
    (item) =>
      matchesAppCity(item.location, options.city) &&
      matchesStudioQuery(options.query, [
        item.title,
        item.category,
        item.location,
        item.clientName,
        item.summary,
        item.divisionSlug,
        ...(item.outcomeMetrics || []),
      ])
  );
}

export function filterStudioEquipment(
  items: EquipmentItem[],
  options: StudioFilterOptions
): EquipmentItem[] {
  return items.filter(
    (item) =>
      matchesAppCity(item.locationCity, options.city) &&
      matchesStudioQuery(options.query, [
        item.name,
        item.category,
        item.locationCity,
        item.ownerName,
        item.description,
        ...(item.specs || []),
      ])
  );
}

export function filterStudioTalent(
  items: TalentPublicProfile[],
  options: StudioFilterOptions
): TalentPublicProfile[] {
  return items.filter(
    (item) =>
      matchesAppCity(item.city, options.city) &&
      matchesStudioQuery(options.query, [
        item.displayName,
        item.category,
        item.city,
        item.bio,
        item.representationStatus,
        ...(item.skills || []),
      ])
  );
}

export function filterStudioOpportunities(
  items: OpportunityRecord[],
  options: StudioFilterOptions
): OpportunityRecord[] {
  return items.filter(
    (item) =>
      matchesAppCity(item.location, options.city) &&
      matchesStudioQuery(options.query, [
        item.title,
        item.category,
        item.location,
        item.description,
        item.divisionSlug,
      ])
  );
}

export function getCityAssetSummary(
  city: string,
  datasets: {
    portfolio: PortfolioProject[];
    equipment: EquipmentItem[];
    talent: TalentPublicProfile[];
    opportunities: OpportunityRecord[];
    coverage: DivisionCityCoverage[];
  }
): CityAssetSummary {
  const portfolioCount = datasets.portfolio.filter((p) => matchesCityFilter(p.location, city)).length;
  const equipmentCount = datasets.equipment.filter((e) => matchesCityFilter(e.locationCity, city)).length;
  const talentCount = datasets.talent.filter((t) => matchesCityFilter(t.city, city)).length;
  const opportunityCount = datasets.opportunities.filter((o) =>
    matchesCityFilter(o.location, city)
  ).length;
  const activeDivisionsCount = datasets.coverage.filter(
    (c) => c.city.toLowerCase() === city.toLowerCase() && c.active
  ).length;

  return {
    city,
    portfolioCount,
    equipmentCount,
    talentCount,
    opportunityCount,
    activeDivisionsCount,
    totalAssets: portfolioCount + equipmentCount + talentCount + opportunityCount,
  };
}

export function isItemSaved(
  items: SavedStudioItem[],
  kind: SavedItemKind,
  id: string
): boolean {
  return items.some((entry) => entry.kind === kind && entry.id === id);
}

export function toggleSavedItem(
  items: SavedStudioItem[],
  candidate: Omit<SavedStudioItem, 'savedAt'>,
  nowIso = new Date().toISOString()
): SavedStudioItem[] {
  const exists = isItemSaved(items, candidate.kind, candidate.id);
  if (exists) {
    return items.filter((entry) => !(entry.kind === candidate.kind && entry.id === candidate.id));
  }
  return [{ ...candidate, savedAt: nowIso }, ...items];
}

export function parseSavedItems(raw: string | null): SavedStudioItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedStudioItem =>
        Boolean(
          item &&
            typeof item === 'object' &&
            (item.kind === 'portfolio' || item.kind === 'equipment' || item.kind === 'talent') &&
            typeof item.id === 'string' &&
            typeof item.slug === 'string' &&
            typeof item.title === 'string' &&
            typeof item.route === 'string'
        )
    );
  } catch {
    return [];
  }
}

export function formatShortlistBriefSummary(items: SavedStudioItem[]): string {
  if (items.length === 0) return '';
  const lines = items.map((item) => `- [${item.kind.toUpperCase()}] ${item.title} (${item.subtitle})`);
  return `Studio Shortlist Attached:\n${lines.join('\n')}`;
}
