import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ExternalLink, MapPin } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { api, type PublicOverviewResponse } from '../../services/api';
import { formatCurrency } from '../../shared/domain';
import { SafeImage } from '../../components/common/SafeImage';
import { EnquiryForm } from '../../components/common/EnquiryForm';

export function HomePage() {
  const [data, setData] = useState<PublicOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getPublicOverview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load studio overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const partners = [
    'Delta Crest Hospitality Group',
    'South-South Sound Collective',
    'Anioma Cine Optics Ltd',
    'Warri Waterfront Bistro',
    'THRiLLZ Ecosystem Partners',
  ];

  return (
    <div className="bg-[#0A0A0A] text-[#FFFFFF]">
      {/* 1. Cinematic Hero Section — Official THRiLLZ Brand Identity */}
      <section className="relative min-h-[80vh] flex items-end border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={BRAND_CONFIG.media.heroCinemaSet}
            alt="THRiLLZ Creative Studio soundstage and cinema camera dolly unit in Delta State"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/75 to-[#0A0A0A]/35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/95 via-[#0A0A0A]/65 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 py-20 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="text-[#FF4D00] tracking-wide font-semibold">
                THRiLLZ Creative Studio · Delta State, Nigeria
              </span>
              <span className="text-zinc-500">·</span>
              <a
                href={BRAND_CONFIG.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#F59E0B] hover:text-[#FFFFFF] transition-colors"
              >
                Part of the THRiLLZ Ecosystem
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.04] text-balance text-[#FFFFFF]">
              {BRAND_CONFIG.tagline}
            </h1>
            <p className="text-base sm:text-lg text-[#FFFFFF]/85 leading-relaxed max-w-2xl">
              The multidisciplinary creative production division of THRiLLZ — bringing brands,
              stories, talent, and live experiences to life across Asaba, Warri, Abraka, and
              Ughelli.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] transition-colors whitespace-nowrap"
              >
                Start a Project
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/portfolio"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold border border-white/25 text-[#FFFFFF] rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Explore Our Work
              </Link>
              <a
                href={BRAND_CONFIG.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#F59E0B] hover:text-[#FFFFFF] transition-colors whitespace-nowrap"
              >
                Visit thrillz.org
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Studio Philosophy & Delta State Launch Geography */}
      <section className="border-b border-white/10 bg-[#121212]">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-mono text-[#FF4D00]">Studio Mandate</p>
            <h2 className="font-display text-2xl font-semibold text-[#FFFFFF] text-balance">
              Every Thrill Leaves a Trail — built with full production infrastructure.
            </h2>
          </div>
          <div className="lg:col-span-8 space-y-6">
            <p className="text-xl sm:text-2xl font-display font-medium text-[#FFFFFF] leading-snug text-balance">
              “{BRAND_CONFIG.philosophy}”
            </p>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-3xl">
              Anchored in <span className="text-[#FFFFFF]">Delta State, Nigeria</span> within the
              THRiLLZ ecosystem (<span className="font-mono text-[#FFFFFF]">thrillz.org</span>),
              THRiLLZ Creative Studio unites commercial production, creative strategy, vetted talent,
              location-verified cinema equipment, and brand activations under one operational system.
            </p>

            {/* Launch City Rollout Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {DELTA_LAUNCH_CITIES.map((loc) => (
                <div
                  key={loc.city}
                  className="p-3.5 rounded-lg bg-[#0A0A0A] border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#FFFFFF] font-semibold inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#FF4D00]" aria-hidden="true" />
                      {loc.city}
                    </span>
                    <span className="text-[#F59E0B] tabular-nums">0{loc.priority}</span>
                  </div>
                  <div className="text-[11px] text-[#A1A1AA]">{loc.tierLabel}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-4 border-t border-white/10">
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FFFFFF] tabular-nums">
                  05
                </div>
                <div className="text-xs text-[#A1A1AA] mt-1">Integrated Divisions</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FFFFFF] tabular-nums">
                  {data ? String(data.allPublishedCount).padStart(2, '0') : '06'}
                </div>
                <div className="text-xs text-[#A1A1AA] mt-1">Published Productions</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FFFFFF] tabular-nums">
                  NGN
                </div>
                <div className="text-xs text-[#A1A1AA] mt-1">Delta State Core Currency</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#FFFFFF] tabular-nums">
                  {data ? String(data.serviceLocations.length).padStart(2, '0') : '04'}
                </div>
                <div className="text-xs text-[#A1A1AA] mt-1">Active Launch Cities</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="max-w-7xl mx-auto px-6 pt-8">
          <div role="alert" className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        </div>
      )}

      {/* 3. Five Business Divisions */}
      <section className="py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-mono text-[#FF4D00] mb-2">Business Architecture</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                Five Core Production Divisions
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap"
            >
              Explore Capabilities & City Coverage
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div key={idx} className="h-64 rounded-xl bg-[#121212] border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
              {(data?.divisions || []).map((div, index) => {
                const spanClass = index < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
                const activeCities = (data?.serviceCoverage || [])
                  .filter((c) => c.divisionSlug === div.slug && c.active)
                  .map((c) => c.city);
                return (
                  <Link
                    key={div.id}
                    to={`/services/${div.slug}`}
                    className={`${spanClass} group flex flex-col justify-between bg-[#121212] border border-white/10 hover:border-[#FF4D00]/60 rounded-xl p-7 transition-colors`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs font-mono text-[#A1A1AA]">
                        <span>Division {div.number}</span>
                        <ArrowUpRight
                          className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#FF4D00] transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors">
                        {div.number}. {div.title}
                      </h3>
                      <p className="text-sm text-[#A1A1AA] leading-relaxed">{div.summary}</p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/10 space-y-1.5 text-xs">
                      <div className="text-zinc-300">{div.services.slice(0, 4).join(' · ')}</div>
                      {activeCities.length > 0 && (
                        <div className="font-mono text-[#F59E0B]">
                          Active Coverage: {activeCities.join(' · ')}
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. Featured Productions & Selected Creative Work */}
      <section className="py-20 border-b border-white/10 bg-[#0E0E0E]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs font-mono text-[#FF4D00] mb-2">Selected Productions</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                Commercials, Films & Live Activations
              </h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FFFFFF] hover:text-[#FF4D00] whitespace-nowrap"
            >
              View Full Portfolio
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {(data?.featuredPortfolio || []).map((project) => (
              <Link
                key={project.id}
                to={`/portfolio/${project.slug}`}
                className="group bg-[#121212] border border-white/10 hover:border-white/25 rounded-xl overflow-hidden flex flex-col transition-colors"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#181818]">
                  <SafeImage
                    src={project.coverImage}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-xs text-[#A1A1AA] mb-2">
                      {project.category} · {project.year} · {project.location}
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#A1A1AA] mt-2 leading-relaxed line-clamp-2">
                      {project.summary}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 text-xs font-mono text-zinc-400">
                    Client: {project.clientName}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Talent & Equipment Infrastructure Split */}
      <section className="py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 space-y-20">
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-mono text-[#FF4D00] mb-2">Division 03 · Talent</p>
                <h2 className="font-display text-3xl font-bold tracking-tight">
                  Verified & Represented Creative Roster
                </h2>
              </div>
              <Link
                to="/talent"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FF4D00] hover:text-[#FF6624] whitespace-nowrap"
              >
                Browse Talent Directory
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(data?.featuredTalent || []).map((t) => (
                <Link
                  key={t.id}
                  to={`/talent/${t.slug}`}
                  className="group bg-[#121212] border border-white/10 hover:border-white/25 rounded-xl p-6 flex items-start gap-4 transition-colors"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#181818]">
                    <SafeImage
                      src={t.portraitUrl}
                      alt={t.displayName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="text-xs font-mono text-[#FF4D00] capitalize">
                      {t.representationStatus} Talent
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] truncate">
                      {t.displayName}
                    </h3>
                    <div className="text-xs text-[#A1A1AA] truncate">
                      {t.category} · {t.city}
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-2 pt-1">{t.bio}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-8 border-t border-white/10">
            <div className="lg:col-span-5 flex flex-col justify-between bg-[#121212] border border-white/10 rounded-xl p-8">
              <div className="space-y-4">
                <p className="text-xs font-mono text-[#FF4D00]">Division 04 · Technical Vault</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-balance">
                  Cinema Cameras, Optics & Production Resources
                </h2>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">
                  Reserve studio-owned and vetted partner kits stationed in Asaba and Warri with
                  transparent NGN pricing and conflict-free scheduling.
                </p>
                <div className="space-y-3 pt-2">
                  {(data?.featuredEquipment || []).map((eq) => (
                    <Link
                      key={eq.id}
                      to={`/equipment/${eq.slug}`}
                      className="flex items-center justify-between gap-4 py-2.5 border-b border-white/10 text-sm hover:text-[#FF4D00] transition-colors"
                    >
                      <span className="truncate font-medium">
                        {eq.name}{' '}
                        <span className="text-xs font-mono text-[#A1A1AA]">({eq.locationCity})</span>
                      </span>
                      <span className="font-mono text-xs text-[#A1A1AA] tabular-nums shrink-0">
                        {formatCurrency(eq.dailyRateMinor, eq.currency)}/day
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
              <div className="pt-6">
                <Link
                  to="/equipment"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold border border-white/20 rounded-lg text-[#FFFFFF] hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Open Equipment Catalogue
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-white/10 min-h-[340px]">
              <SafeImage
                src={BRAND_CONFIG.media.equipmentRig}
                alt="Modular digital cinema camera package on studio prep bench"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Collaborators & Open Production Calls */}
      <section className="py-16 border-b border-white/10 bg-[#121212]">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-white/10">
            <div className="text-xs font-mono text-[#A1A1AA]">
              Selected Clients & THRiLLZ Ecosystem Partners
            </div>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-display font-medium text-[#FFFFFF]/80">
              {partners.map((partner) => (
                <span key={partner}>{partner}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-mono text-[#FF4D00]">Opportunities & Casting</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
                Open Production Calls & Talent Representation Intake
              </h2>
              <p className="text-sm text-[#A1A1AA]">
                Creators, directors, performers, crew members, and equipment partners across Asaba,
                Warri, Abraka, and Ughelli can apply directly or register a Studio profile.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/careers"
                className="px-5 py-2.5 text-sm font-semibold bg-white/10 text-[#FFFFFF] rounded-lg hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                View Open Calls ({data?.openOpportunities.length ?? 3})
              </Link>
              <Link
                to="/auth/register"
                className="px-5 py-2.5 text-sm font-semibold border border-[#FF4D00]/70 text-[#FF4D00] rounded-lg hover:bg-[#FF4D00]/10 transition-colors whitespace-nowrap"
              >
                Register Profile
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Project Enquiry Section */}
      <section id="start-project" className="py-20">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-mono text-[#FF4D00]">Start a Production</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
              Commission a Film, Campaign, Talent Unit or Activation
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Submit your brief to our Delta State production desk. Whether you are a new client or
              a business already listed on <span className="text-[#FFFFFF]">thrillz.org</span>,
              every enquiry receives a tracked reference and division coverage check.
            </p>
            <div className="pt-4 space-y-2 text-xs font-mono text-zinc-400">
              <div>Launch Rollout: Asaba (Primary) · Warri (Simultaneous) · Abraka · Ughelli</div>
              <div>Commercial Currencies: NGN (Default) · USD · GBP · EUR</div>
            </div>
          </div>
          <div className="lg:col-span-7 bg-[#121212] border border-white/10 rounded-xl p-6 sm:p-8">
            <EnquiryForm compact />
          </div>
        </div>
      </section>
    </div>
  );
}
