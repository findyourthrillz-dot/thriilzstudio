import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useStudioApp } from '../../context/StudioAppContext';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { OpportunityRecord } from '../../shared/types';
import { formatShortlistBriefSummary } from '../../utils/studioApp';
import { EnquiryForm } from '../../components/common/EnquiryForm';

export function ContactPage() {
  const { selectedCity, savedItems } = useStudioApp();
  const initialCity = selectedCity !== 'All Delta' ? selectedCity : undefined;
  const initialBrief = formatShortlistBriefSummary(savedItems);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-mono text-[#FFB703]">
          Studio Desk · {BRAND_CONFIG.studioSlogan}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
          Start a Project with THRiLLZ Creative Studio
        </h1>
        <p className="text-sm sm:text-base text-[#FFFFFF]/90 leading-relaxed">
          {BRAND_CONFIG.supportingStatement}
        </p>
        <p className="text-sm text-[#A3A3A3] leading-relaxed">
          Share your brief, campaign timeline, talent request, or equipment scope. Our launch
          operations serve Asaba, Warri, Abraka, and Ughelli across Delta State, Nigeria — plus
          regional shoots and THRiLLZ UNIVERSE business campaigns by arrangement.
        </p>

        <div className="bg-[#121212] border border-[#262626] rounded-2xl p-6 space-y-4 text-sm">
          <div>
            <div className="text-xs font-mono text-[#A3A3A3]">Studio Operations Email</div>
            <div className="text-[#FFFFFF] font-medium mt-0.5">{BRAND_CONFIG.contactEmail}</div>
          </div>
          <div>
            <div className="text-xs font-mono text-[#A3A3A3]">THRiLLZ UNIVERSE Desk</div>
            <div className="text-[#FFFFFF] font-medium mt-0.5">
              {BRAND_CONFIG.ecosystemSupportEmail}
            </div>
          </div>
          <div>
            <div className="text-xs font-mono text-[#A3A3A3]">Production Line</div>
            <div className="text-[#FFFFFF] font-medium mt-0.5">{BRAND_CONFIG.contactPhone}</div>
          </div>
          <div>
            <div className="text-xs font-mono text-[#A3A3A3]">Operating Base &amp; Launch Hubs</div>
            <div className="text-[#FFFFFF] font-medium mt-0.5">{BRAND_CONFIG.headquarters}</div>
            <div className="text-xs text-[#A3A3A3] mt-1">
              {DELTA_LAUNCH_CITIES.map((c) => `${c.priority}. ${c.city} (${c.tierLabel})`).join(' · ')}
            </div>
          </div>
          <div className="pt-3 border-t border-[#1F1F1F]">
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F59E0B] hover:text-[#FFFFFF] transition-colors"
            >
              Return to THRiLLZ Platform (thrillz.org)
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-[#121212] border border-[#262626] rounded-2xl p-6 sm:p-8">
        <EnquiryForm initialCity={initialCity} initialBrief={initialBrief} />
      </div>
    </div>
  );
}

export function CareersPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getOpportunities()
      .then((res) => setOpportunities(res.items))
      .finally(() => setLoading(false));
  }, []);

  async function handleQuickApply(oppId: string) {
    setError('');
    setMessage('');
    setApplyingId(oppId);
    try {
      await api.applyToOpportunity(oppId, 'Applied via THRiLLZ Opportunities Board.');
      setMessage('Application submitted to Casting & Production Desk.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply.');
    } finally {
      setApplyingId(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-mono text-[#FF4D00]">Careers, Casting &amp; Crew Calls</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Creative Opportunities &amp; Production Calls
          </h1>
          <p className="text-base text-[#A3A3A3]">
            Open roles across film shoots, brand campaigns, live activations, and studio crew units
            in Asaba, Warri, Abraka, and Ughelli.
          </p>
        </div>
        {!user && (
          <Link
            to="/auth/register"
            className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap self-start"
          >
            Register Talent or Crew Profile
          </Link>
        )}
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-12 text-center text-sm text-[#A3A3A3]">
          No open opportunities at the moment. Register your profile for future casting alerts.
        </div>
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="bg-[#121212] border border-[#262626] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-3xl">
                <div className="text-xs font-mono text-[#FF4D00]">
                  {opp.reference} · {opp.category} · {opp.location}
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#FFFFFF]">{opp.title}</h2>
                <p className="text-sm text-[#A3A3A3] leading-relaxed">{opp.description}</p>
                <div className="text-xs font-mono text-[#A3A3A3] pt-1">
                  Dates: {opp.shootDates} · Compensation: {opp.compensationLabel}
                </div>
              </div>

              <div className="shrink-0">
                {user ? (
                  <button
                    type="button"
                    disabled={applyingId === opp.id}
                    onClick={() => handleQuickApply(opp.id)}
                    className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    {applyingId === opp.id ? 'Submitting…' : 'Apply for Opportunity'}
                  </button>
                ) : (
                  <Link
                    to="/auth/login"
                    className="inline-block px-5 py-2.5 text-sm font-semibold border border-[#262626] rounded-xl hover:bg-[#1F1F1F] transition-colors whitespace-nowrap"
                  >
                    Sign In to Apply
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
