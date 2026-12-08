import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Camera,
  Compass,
  ExternalLink,
  Film,
  Layers,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useStudioApp } from '../../context/StudioAppContext';
import { api } from '../../services/api';
import { evaluateDivisionCityAvailability, formatCurrency } from '../../shared/domain';
import type {
  DivisionCityCoverage,
  EquipmentItem,
  OpportunityRecord,
  PortfolioProject,
  ServiceDivision,
  TalentPublicProfile,
} from '../../shared/types';
import {
  filterStudioEquipment,
  filterStudioOpportunities,
  filterStudioPortfolio,
  filterStudioTalent,
  getCityAssetSummary,
  type AppModuleTab,
} from '../../utils/studioApp';
import { SafeImage } from '../../components/common/SafeImage';
import { KineticSloganHero } from '../../components/common/StudioSloganMotion';

const CITY_MEDIA: Record<string, string> = {
  Asaba: BRAND_CONFIG.media.heroCinemaSet,
  Warri: BRAND_CONFIG.media.portfolioMusicVideo,
  Abraka: BRAND_CONFIG.media.portfolioActivation,
  Ughelli: BRAND_CONFIG.media.portfolioCommercial,
};

export function HomePage() {
  const { selectedCity, setSelectedCity, isSaved, toggleSaved, openBriefModal } = useStudioApp();

  const [divisions, setDivisions] = useState<ServiceDivision[]>([]);
  const [serviceCoverage, setServiceCoverage] = useState<DivisionCityCoverage[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioProject[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [talent, setTalent] = useState<TalentPublicProfile[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [activeModule, setActiveModule] = useState<AppModuleTab>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.getPublicOverview(),
      api.getPortfolio(),
      api.getPublicEquipment(),
      api.getPublicTalent(),
      api.getOpportunities(),
    ])
      .then(([overviewRes, portfolioRes, equipRes, talentRes, oppRes]) => {
        if (!active) return;
        setDivisions(overviewRes.divisions);
        setServiceCoverage(overviewRes.serviceCoverage);
        setPortfolio(portfolioRes.items);
        setEquipment(equipRes.items);
        setTalent(talentRes.items);
        setOpportunities(oppRes.items);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load Studio workspace.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredPortfolio = useMemo(
    () => filterStudioPortfolio(portfolio, { city: selectedCity, query: activeQuery }),
    [portfolio, selectedCity, activeQuery]
  );

  const filteredEquipment = useMemo(
    () => filterStudioEquipment(equipment, { city: selectedCity, query: activeQuery }),
    [equipment, selectedCity, activeQuery]
  );

  const filteredTalent = useMemo(
    () => filterStudioTalent(talent, { city: selectedCity, query: activeQuery }),
    [talent, selectedCity, activeQuery]
  );

  const filteredOpportunities = useMemo(
    () => filterStudioOpportunities(opportunities, { city: selectedCity, query: activeQuery }),
    [opportunities, selectedCity, activeQuery]
  );

  const filteredDivisions = useMemo(() => {
    if (!activeQuery.trim()) return divisions;
    const q = activeQuery.trim().toLowerCase();
    return divisions.filter(
      (div) =>
        div.title.toLowerCase().includes(q) ||
        div.summary.toLowerCase().includes(q) ||
        div.services.some((s) => s.toLowerCase().includes(q))
    );
  }, [divisions, activeQuery]);

  const totalMatches =
    filteredPortfolio.length +
    filteredEquipment.length +
    filteredTalent.length +
    filteredOpportunities.length;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setActiveQuery('');
    setSelectedCity('All Delta');
    setActiveModule('all');
  }

  const moduleTabs: Array<{
    id: AppModuleTab;
    label: string;
    count?: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', label: 'All Studio', icon: Compass },
    { id: 'portfolio', label: 'Productions', count: filteredPortfolio.length, icon: Film },
    { id: 'equipment', label: 'Equipment Vault', count: filteredEquipment.length, icon: Camera },
    { id: 'talent', label: 'Talent Roster', count: filteredTalent.length, icon: Users },
    { id: 'divisions', label: 'Divisions', count: filteredDivisions.length, icon: Layers },
    { id: 'opportunities', label: 'Open Calls', count: filteredOpportunities.length, icon: Briefcase },
  ];

  const showPortfolio = activeModule === 'all' || activeModule === 'portfolio';
  const showEquipment = activeModule === 'all' || activeModule === 'equipment';
  const showTalent = activeModule === 'all' || activeModule === 'talent';
  const showDivisions = activeModule === 'all' || activeModule === 'divisions';
  const showOpportunities = activeModule === 'all' || activeModule === 'opportunities';

  const activeCityBadge =
    selectedCity === 'All Delta'
      ? 'DELTA STATE · ASABA, WARRI, ABRAKA & UGHELLI'
      : `DELTA STATE · ${selectedCity.toUpperCase()} HUB`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* 1. Contained App Spotlight Card (Modeled on thrillz.org hero container) */}
      <section
        aria-label="THRiLLZ Creative Studio Spotlight"
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#262626] bg-[#121212] p-6 sm:p-10"
      >
        <div className="absolute inset-0 pointer-events-none">
          <SafeImage
            src={BRAND_CONFIG.media.heroCinemaSet}
            alt="THRiLLZ Creative Studio production unit"
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121212] via-[#121212]/90 to-[#121212]/45" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_20%,rgba(255,77,0,0.18),transparent_55%)]" />
        </div>

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-xs font-mono">
            <span className="text-[#FFB703] font-semibold">{activeCityBadge}</span>
            <span className="hidden sm:inline text-[#A3A3A3]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#A3A3A3]">Five Integrated Divisions</span>
          </div>

          <KineticSloganHero compact />

          <p className="text-sm sm:text-base text-[#A3A3A3] leading-relaxed max-w-xl">
            {BRAND_CONFIG.supportingStatement}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => openBriefModal()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              Start a Project
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs font-mono text-[#A3A3A3]">
              {BRAND_CONFIG.studioRole} ·{' '}
              <a
                href={BRAND_CONFIG.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#F59E0B] hover:text-[#FFFFFF] inline-flex items-center gap-1"
              >
                THRiLLZ ({BRAND_CONFIG.parentSlogan})
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </span>
          </div>
        </div>
      </section>

      {/* 2. Unified Live Search & Interactive Module Filter Strip (Modeled on thrillz.org) */}
      <section aria-label="Search and filter Studio catalog" className="space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="bg-[#121212] border border-[#262626] focus-within:border-[#FF4D00]/70 rounded-2xl p-1.5 flex items-center gap-2 transition-colors"
        >
          <Search className="w-4 h-4 text-[#A3A3A3] ml-3 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setActiveQuery(e.target.value);
            }}
            aria-label="Search productions, cinema equipment, talent, or services"
            placeholder="Search gear, talent, or work..."
            className="flex-1 min-w-0 bg-transparent px-2 py-2 text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/70 focus:outline-none"
          />
          {(searchInput || selectedCity !== 'All Delta') && (
            <button
              type="button"
              onClick={clearFilters}
              aria-label="Clear search and city filters"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] rounded-lg hover:bg-[#1F1F1F] transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Search</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </form>

        <div
          role="tablist"
          aria-label="Filter Studio modules"
          className="flex items-center gap-2.5 overflow-x-auto pb-1"
        >
          {moduleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveModule(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FF4D00]/15 border-[#FF4D00] text-[#FFFFFF]'
                    : 'bg-[#121212] border-[#262626] text-[#A3A3A3] hover:text-[#FFFFFF] hover:border-[#3A3A3A]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${active ? 'text-[#FF4D00]' : 'text-[#A3A3A3]'}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="font-mono text-[11px] text-[#A3A3A3] tabular-nums">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {(activeQuery || selectedCity !== 'All Delta') && !loading && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A3A3A3] px-1">
            <span>
              Showing <span className="text-[#FFFFFF] font-mono tabular-nums">{totalMatches}</span>{' '}
              matching Studio records
              {selectedCity !== 'All Delta' ? ` in ${selectedCity}` : ' across Delta State'}
              {activeQuery ? ` for “${activeQuery}”` : ''}.
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="font-mono text-[#FF4D00] hover:underline"
            >
              Show All Studio Inventory
            </button>
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl bg-[#121212] border border-[#262626] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {/* 3. Shelf A: Selected Productions */}
          {showPortfolio && (
            <section aria-label="Selected Studio Productions" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
                    SELECTED PRODUCTIONS{' '}
                    <span className="font-mono text-sm font-normal text-[#A3A3A3] tabular-nums">
                      ({filteredPortfolio.length})
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A3A3A3]">
                    Commercials, music films, documentaries, and activations across Delta State
                  </p>
                </div>
                <Link
                  to="/portfolio"
                  className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap shrink-0"
                >
                  SEE ALL
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {filteredPortfolio.length === 0 ? (
                <div className="bg-[#121212] border border-[#262626] rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm text-[#A3A3A3]">
                    No published productions match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl text-[#FFFFFF] hover:border-[#FF4D00]/60"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(activeModule === 'all' ? filteredPortfolio.slice(0, 3) : filteredPortfolio).map(
                    (project) => {
                      const saved = isSaved('portfolio', project.id);
                      return (
                        <div
                          key={project.id}
                          className="group relative bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl overflow-hidden flex flex-col transition-colors"
                        >
                          <div className="relative aspect-[16/10] bg-[#181818] overflow-hidden">
                            <Link to={`/portfolio/${project.slug}`} className="block w-full h-full">
                              <SafeImage
                                src={project.coverImage}
                                alt={project.title}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            </Link>
                            <button
                              type="button"
                              aria-label={
                                saved
                                  ? `Remove ${project.title} from shortlist`
                                  : `Save ${project.title} to shortlist`
                              }
                              aria-pressed={saved}
                              onClick={() =>
                                toggleSaved({
                                  kind: 'portfolio',
                                  id: project.id,
                                  slug: project.slug,
                                  title: project.title,
                                  subtitle: `${project.category} · ${project.location}`,
                                  imageUrl: project.coverImage,
                                  route: `/portfolio/${project.slug}`,
                                })
                              }
                              className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
                                saved
                                  ? 'bg-[#FF4D00] border-[#FF4D00] text-[#0A0A0A]'
                                  : 'bg-[#0A0A0A]/80 border-[#262626] text-[#FFFFFF] hover:border-[#FF4D00]'
                              }`}
                            >
                              <Bookmark
                                className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <Link
                            to={`/portfolio/${project.slug}`}
                            className="p-5 flex-1 flex flex-col justify-between space-y-3"
                          >
                            <div className="space-y-1.5">
                              <h3 className="font-display text-base sm:text-lg font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors line-clamp-1">
                                {project.title}
                              </h3>
                              <div className="text-xs text-[#A3A3A3] flex items-center gap-1.5 truncate">
                                <MapPin className="w-3.5 h-3.5 text-[#FF4D00] shrink-0" aria-hidden="true" />
                                <span className="truncate">{project.location}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{project.year}</span>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[#1F1F1F] flex items-center justify-between text-xs">
                              <span className="text-[#A3A3A3]">{project.category}</span>
                              <span className="font-mono text-[#FFFFFF] truncate max-w-[55%]">
                                {project.clientName}
                              </span>
                            </div>
                          </Link>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </section>
          )}

          {/* 4. Shelf B: Cinema Equipment Vault */}
          {showEquipment && (
            <section aria-label="Cinema Equipment Vault" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
                    CINEMA GEAR{' '}
                    {selectedCity !== 'All Delta' ? `IN ${selectedCity.toUpperCase()} ` : ''}
                    <span className="font-mono text-sm font-normal text-[#A3A3A3] tabular-nums">
                      ({filteredEquipment.length})
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A3A3A3]">
                    Studio-owned &amp; vetted partner packages with live NGN rates and date checking
                  </p>
                </div>
                <Link
                  to="/equipment"
                  className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap shrink-0"
                >
                  SEE ALL
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {filteredEquipment.length === 0 ? (
                <div className="bg-[#121212] border border-[#262626] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#A3A3A3]">
                    No kits are stationed directly in {selectedCity}. Kits dispatch from our Asaba
                    and Warri hubs on schedule.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCity('All Delta')}
                    className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl text-[#FFFFFF] hover:border-[#FF4D00]/60 whitespace-nowrap shrink-0"
                  >
                    View Asaba &amp; Warri Gear
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(activeModule === 'all' ? filteredEquipment.slice(0, 3) : filteredEquipment).map(
                    (eq) => {
                      const saved = isSaved('equipment', eq.id);
                      return (
                        <div
                          key={eq.id}
                          className="group relative bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl overflow-hidden flex flex-col transition-colors"
                        >
                          <div className="relative aspect-[16/10] bg-[#181818] overflow-hidden">
                            <Link to={`/equipment/${eq.slug}`} className="block w-full h-full">
                              <SafeImage
                                src={eq.imageUrl}
                                alt={eq.name}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                              />
                            </Link>
                            <button
                              type="button"
                              aria-label={
                                saved
                                  ? `Remove ${eq.name} from shortlist`
                                  : `Save ${eq.name} to shortlist`
                              }
                              aria-pressed={saved}
                              onClick={() =>
                                toggleSaved({
                                  kind: 'equipment',
                                  id: eq.id,
                                  slug: eq.slug,
                                  title: eq.name,
                                  subtitle: `${eq.category} · ${eq.locationCity} · ${formatCurrency(eq.dailyRateMinor, eq.currency)}/day`,
                                  imageUrl: eq.imageUrl,
                                  route: `/equipment/${eq.slug}`,
                                })
                              }
                              className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
                                saved
                                  ? 'bg-[#FF4D00] border-[#FF4D00] text-[#0A0A0A]'
                                  : 'bg-[#0A0A0A]/80 border-[#262626] text-[#FFFFFF] hover:border-[#FF4D00]'
                              }`}
                            >
                              <Bookmark
                                className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <Link
                            to={`/equipment/${eq.slug}`}
                            className="p-5 flex-1 flex flex-col justify-between space-y-3"
                          >
                            <div className="space-y-1.5">
                              <h3 className="font-display text-base sm:text-lg font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors line-clamp-1">
                                {eq.name}
                              </h3>
                              <div className="text-xs text-[#A3A3A3] flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#FF4D00] shrink-0" aria-hidden="true" />
                                <span>{eq.locationCity}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  {eq.ownershipType === 'studio_owned' ? 'Studio Vault' : eq.ownerName}
                                </span>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-[#1F1F1F] flex items-center justify-between text-xs">
                              <span className="text-[#A3A3A3]">{eq.category}</span>
                              <span className="font-mono font-bold text-[#FFFFFF] tabular-nums">
                                <span className="text-[#A3A3A3] font-normal mr-1">from</span>
                                {formatCurrency(eq.dailyRateMinor, eq.currency)}/day
                              </span>
                            </div>
                          </Link>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </section>
          )}

          {/* 5. Shelf C: Verified Talent Roster */}
          {showTalent && (
            <section aria-label="Verified Studio Talent Roster" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
                    VERIFIED TALENT{' '}
                    {selectedCity !== 'All Delta' ? `IN ${selectedCity.toUpperCase()} ` : ''}
                    <span className="font-mono text-sm font-normal text-[#A3A3A3] tabular-nums">
                      ({filteredTalent.length})
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A3A3A3]">
                    Screened directors, cinematographers, performers, and sound specialists
                  </p>
                </div>
                <Link
                  to="/talent"
                  className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap shrink-0"
                >
                  SEE ALL
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {filteredTalent.length === 0 ? (
                <div className="bg-[#121212] border border-[#262626] rounded-2xl p-6 flex items-center justify-between gap-4">
                  <p className="text-sm text-[#A3A3A3]">
                    No verified talent match this filter right now.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl text-[#FFFFFF]"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(activeModule === 'all' ? filteredTalent.slice(0, 3) : filteredTalent).map(
                    (t) => {
                      const saved = isSaved('talent', t.id);
                      return (
                        <div
                          key={t.id}
                          className="group relative bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl p-5 flex items-start gap-4 transition-colors"
                        >
                          <Link
                            to={`/talent/${t.slug}`}
                            className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#181818] border border-[#262626] block"
                          >
                            <SafeImage
                              src={t.portraitUrl}
                              alt={t.displayName}
                              className="w-full h-full object-cover object-top"
                            />
                          </Link>
                          <div className="flex-1 min-w-0 pr-7 space-y-1">
                            <div className="text-[11px] font-mono text-[#FF4D00] capitalize">
                              {t.representationStatus} Talent
                            </div>
                            <Link
                              to={`/talent/${t.slug}`}
                              className="block font-display text-base font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] truncate"
                            >
                              {t.displayName}
                            </Link>
                            <div className="text-xs text-[#A3A3A3] truncate">
                              {t.category} · {t.city}
                            </div>
                            <p className="text-xs text-[#A3A3A3] line-clamp-2 pt-0.5">{t.bio}</p>
                          </div>
                          <button
                            type="button"
                            aria-label={
                              saved
                                ? `Remove ${t.displayName} from shortlist`
                                : `Save ${t.displayName} to shortlist`
                            }
                            aria-pressed={saved}
                            onClick={() =>
                              toggleSaved({
                                kind: 'talent',
                                id: t.id,
                                slug: t.slug,
                                title: t.displayName,
                                subtitle: `${t.category} · ${t.city}`,
                                imageUrl: t.portraitUrl,
                                route: `/talent/${t.slug}`,
                              })
                            }
                            className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                              saved
                                ? 'bg-[#FF4D00] border-[#FF4D00] text-[#0A0A0A]'
                                : 'bg-[#0A0A0A] border-[#262626] text-[#A3A3A3] hover:text-[#FFFFFF] hover:border-[#FF4D00]'
                            }`}
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </section>
          )}

          {/* 6. Shelf D: Studio Divisions (City-Aware Operational Status) */}
          {showDivisions && (
            <section aria-label="Five Studio Divisions" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
                    STUDIO DIVISIONS{' '}
                    <span className="font-mono text-sm font-normal text-[#A3A3A3] tabular-nums">
                      ({filteredDivisions.length})
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A3A3A3]">
                    {selectedCity === 'All Delta'
                      ? 'Five integrated creative operations across Delta State'
                      : `Live operational readiness in ${selectedCity}`}
                  </p>
                </div>
                <Link
                  to="/services"
                  className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap shrink-0"
                >
                  SEE ALL
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {filteredDivisions.map((div) => {
                  const coverage =
                    selectedCity === 'All Delta'
                      ? null
                      : evaluateDivisionCityAvailability(
                          div.slug,
                          selectedCity,
                          serviceCoverage,
                          talent,
                          equipment
                        );

                  return (
                    <Link
                      key={div.id}
                      to={`/services/${div.slug}`}
                      className="group bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl p-4 flex flex-col justify-between space-y-4 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-[#FF4D00]">{div.number}</span>
                          {coverage ? (
                            <span
                              className={
                                coverage.available ? 'text-emerald-400' : 'text-[#F59E0B]'
                              }
                            >
                              {coverage.available ? 'Active' : 'On Request'}
                            </span>
                          ) : (
                            <span className="text-[#A3A3A3]">Delta State</span>
                          )}
                        </div>
                        <h3 className="font-display text-sm font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors">
                          {div.shortTitle}
                        </h3>
                        <p className="text-xs text-[#A3A3A3] line-clamp-2 leading-relaxed">
                          {div.services.slice(0, 3).join(' · ')}
                        </p>
                      </div>
                      <div className="text-[11px] font-mono text-[#A3A3A3] group-hover:text-[#FFFFFF] flex items-center justify-between pt-2 border-t border-[#1F1F1F]">
                        <span>Open Division</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* 7. Shelf E: Open Production Calls */}
          {showOpportunities && filteredOpportunities.length > 0 && (
            <section aria-label="Open Production Calls" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF]">
                    OPEN CALLS &amp; CASTING{' '}
                    <span className="font-mono text-sm font-normal text-[#A3A3A3] tabular-nums">
                      ({filteredOpportunities.length})
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#A3A3A3]">
                    Active production crew, performer, and experiential lead briefs
                  </p>
                </div>
                <Link
                  to="/careers"
                  className="inline-flex items-center gap-1 text-xs font-bold font-mono text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap shrink-0"
                >
                  SEE ALL
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredOpportunities.map((opp) => (
                  <Link
                    key={opp.id}
                    to="/careers"
                    className="group bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl p-5 flex flex-col justify-between space-y-3 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono text-[#FFB703]">
                        {opp.category} · {opp.location}
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors">
                        {opp.title}
                      </h3>
                      <p className="text-xs text-[#A3A3A3] line-clamp-2">{opp.description}</p>
                    </div>
                    <div className="pt-3 border-t border-[#1F1F1F] flex items-center justify-between text-xs font-mono">
                      <span className="text-[#FFFFFF]">{opp.compensationLabel}</span>
                      <span className="text-[#A3A3A3]">{opp.shootDates}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 8. Interactive Delta State City Corridor Switcher (Modeled on thrillz.org "Exploring Asaba") */}
      <section aria-label="Delta State Launch Corridors" className="pt-4 space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#FF4D00]">Delta State Corridors</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
              {selectedCity === 'All Delta' ? 'Explore Launch Cities' : `Exploring ${selectedCity}`}
            </h2>
          </div>
          {selectedCity !== 'All Delta' && (
            <button
              type="button"
              onClick={() => setSelectedCity('All Delta')}
              className="text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF] underline underline-offset-4"
            >
              Browse All Cities
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DELTA_LAUNCH_CITIES.map((loc) => {
            const summary = getCityAssetSummary(loc.city, {
              portfolio,
              equipment,
              talent,
              opportunities,
              coverage: serviceCoverage,
            });
            const isActive = selectedCity.toLowerCase() === loc.city.toLowerCase();

            return (
              <button
                key={loc.city}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedCity(isActive ? 'All Delta' : loc.city)}
                className={`group relative h-44 rounded-2xl overflow-hidden border text-left transition-all ${
                  isActive
                    ? 'border-[#FF4D00] ring-1 ring-[#FF4D00]/40'
                    : 'border-[#262626] hover:border-[#FF4D00]/60'
                }`}
              >
                <SafeImage
                  src={CITY_MEDIA[loc.city] || BRAND_CONFIG.media.heroCinemaSet}
                  alt={`${loc.city} studio production corridor`}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/55 to-transparent" />

                <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#FFB703]">{loc.tierLabel}</span>
                    {isActive && (
                      <span className="text-[#FF4D00] font-bold">(Active City)</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#FFFFFF]">{loc.city}</h3>
                    <p className="text-xs text-[#A3A3A3] tabular-nums">
                      {summary.totalAssets} Studio assets · {summary.activeDivisionsCount} active
                      divisions
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 9. Compact App Action Strip */}
      <section
        aria-label="Commission a Production"
        className="bg-[#121212] border border-[#262626] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono text-[#FFB703]">{BRAND_CONFIG.studioSlogan}</div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
            Ready to book crew, cinema gear, or a full campaign unit?
          </h2>
          <p className="text-xs sm:text-sm text-[#A3A3A3]">
            Submit a brief directly in the Studio app or sign in with your THRiLLZ account to track
            milestones, deliverables, and equipment rentals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/auth/login"
            className="px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#1F1F1F] border border-[#262626] text-[#FFFFFF] rounded-xl hover:border-[#FF4D00]/60 transition-colors whitespace-nowrap"
          >
            Open Portal
          </Link>
          <button
            type="button"
            onClick={() => openBriefModal()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
          >
            Start Quick Brief
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
