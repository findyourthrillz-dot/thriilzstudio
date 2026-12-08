import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, MapPin, ShieldCheck } from 'lucide-react';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useStudioApp } from '../../context/StudioAppContext';
import { api } from '../../services/api';
import type { TalentPublicProfile } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';

const TALENT_FILTERS = [
  { label: 'All Verified Talent', value: 'all' },
  { label: 'Represented Roster', value: 'represented' },
  { label: 'Studio Verified', value: 'verified' },
  { label: 'Independent Creatives', value: 'independent' },
];

const CITY_FILTERS = ['All Delta', ...DELTA_LAUNCH_CITIES.map((c) => c.city)];

export function TalentDirectoryPage() {
  const { selectedCity, setSelectedCity, isSaved, toggleSaved } = useStudioApp();
  const [items, setItems] = useState<TalentPublicProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getPublicTalent(statusFilter, selectedCity === 'All Delta' ? undefined : selectedCity)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [statusFilter, selectedCity]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-mono text-[#FF4D00]">Division 03 · Delta State Talent Roster</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            Verified &amp; Represented Creative Professionals
          </h1>
          <p className="text-sm sm:text-base text-[#A3A3A3]">
            THRiLLZ Creative Studio enforces verified screening across Asaba, Warri, Abraka, and
            Ughelli—keeping registered applicants distinct from studio-verified and officially
            represented talent.
          </p>
        </div>
        <Link
          to="/auth/register"
          className="px-5 py-2.5 text-sm font-bold border border-[#FF4D00]/70 text-[#FF4D00] rounded-xl hover:bg-[#FF4D00]/10 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          Apply as Talent
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#262626]">
        <div className="inline-flex flex-wrap gap-1.5 bg-[#121212] border border-[#262626] p-1.5 rounded-xl">
          {TALENT_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === f.value
                  ? 'bg-[#FF4D00] text-[#0A0A0A]'
                  : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 bg-[#121212] border border-[#262626] p-1 rounded-xl"
          role="group"
          aria-label="Filter talent by Delta State city"
        >
          {CITY_FILTERS.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors whitespace-nowrap ${
                selectedCity === city
                  ? 'bg-[#1F1F1F] text-[#FFFFFF] border border-[#FF4D00]/60'
                  : 'text-[#A3A3A3] hover:text-[#FFFFFF] border border-transparent'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#121212] border border-[#262626] rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm text-[#A3A3A3]">
            No verified talent profiles match this tier and city filter ({selectedCity}) right now.
          </p>
          {selectedCity !== 'All Delta' && (
            <button
              type="button"
              onClick={() => setSelectedCity('All Delta')}
              className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] text-[#FFFFFF] rounded-xl hover:bg-[#262626]"
            >
              Show All Delta Cities
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((t) => {
            const saved = isSaved('talent', t.id);
            return (
              <div
                key={t.id}
                className="group relative bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl p-5 flex flex-col justify-between space-y-5 transition-colors"
              >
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
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>

                <Link to={`/talent/${t.slug}`} className="flex items-start gap-4 pr-8">
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#181818] border border-[#262626]">
                    <SafeImage
                      src={t.portraitUrl}
                      alt={t.displayName}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-mono text-[#FF4D00] capitalize">
                      {t.representationStatus}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] truncate">
                      {t.displayName}
                    </h2>
                    <div className="text-xs text-[#A3A3A3]">{t.category}</div>
                  </div>
                </Link>

                <Link to={`/talent/${t.slug}`} className="text-sm text-[#A3A3A3] line-clamp-2 leading-relaxed">
                  {t.bio}
                </Link>

                <div className="pt-4 border-t border-[#1F1F1F] flex items-center justify-between text-xs text-[#A3A3A3]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
                    {t.city}, {t.state || 'Delta State'}
                  </span>
                  <span className="capitalize">{t.availabilityStatus.replace('_', ' ')}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TalentProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [talent, setTalent] = useState<TalentPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getTalentBySlug(slug)
      .then((res) => setTalent(res.item))
      .catch(() => setTalent(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-5xl mx-auto px-6 py-20 text-sm text-[#A3A3A3]">Loading profile…</div>;
  }

  if (!talent) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-bold">Profile Unavailable</h1>
        <p className="text-sm text-[#A3A3A3]">
          This talent profile either does not exist or has not yet completed studio verification.
        </p>
        <Link to="/talent" className="text-sm text-[#FF4D00] hover:underline">
          Back to Talent Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-14 space-y-10">
      <Link
        to="/talent"
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to Talent Directory
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-[#121212] border border-[#262626] rounded-xl p-8 items-start">
        <div className="md:col-span-4 aspect-square rounded-xl overflow-hidden bg-[#181818] border border-[#262626]">
          <SafeImage
            src={talent.portraitUrl}
            alt={talent.displayName}
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="md:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 text-[#FF4D00] capitalize">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {talent.representationStatus} Talent
            </span>
            <span className="text-[#A3A3A3]">·</span>
            <span className="text-[#A3A3A3]">{talent.experienceYears} yrs experience</span>
            <span className="text-[#A3A3A3]">·</span>
            <span className="text-[#FFFFFF] capitalize">
              {talent.availabilityStatus.replace('_', ' ')}
            </span>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">{talent.displayName}</h1>
            <p className="text-sm text-[#A3A3A3] mt-1">
              {talent.category} · {talent.city}, {talent.state || 'Delta State'}, {talent.country}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#FFFFFF]/90 leading-relaxed">{talent.bio}</p>

          <div className="pt-2">
            <div className="text-xs font-mono text-[#A3A3A3] mb-2">Specialisations</div>
            <div className="text-sm text-[#FFFFFF]">{talent.skills.join(' · ')}</div>
          </div>

          <div className="pt-4 border-t border-[#1F1F1F] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#A3A3A3]">
              Direct contact details are privacy-protected. Bookings are routed through THRiLLZ
              Talent Desk.
            </p>
            <Link
              to="/contact"
              className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              Request Talent Booking
            </Link>
          </div>
        </div>
      </div>

      {talent.portfolioHighlights.length > 0 && (
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-4">
          <h2 className="font-display text-xl font-semibold">Selected Credits</h2>
          <div className="divide-y divide-[#1F1F1F]">
            {talent.portfolioHighlights.map((h) => (
              <div key={h.title} className="py-3 flex items-center justify-between text-sm">
                <span className="font-medium text-[#FFFFFF]">{h.title}</span>
                <span className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                  {h.format} · {h.year}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
