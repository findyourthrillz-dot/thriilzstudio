import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, ShieldCheck } from 'lucide-react';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { api } from '../../services/api';
import type { TalentPublicProfile } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';

const TALENT_FILTERS = [
  { label: 'All Verified Talent', value: 'all' },
  { label: 'Represented Roster', value: 'represented' },
  { label: 'Studio Verified', value: 'verified' },
  { label: 'Independent Creatives', value: 'independent' },
];

const CITY_FILTERS = ['All Cities', ...DELTA_LAUNCH_CITIES.map((c) => c.city)];

export function TalentDirectoryPage() {
  const [items, setItems] = useState<TalentPublicProfile[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getPublicTalent(statusFilter, cityFilter === 'All Cities' ? undefined : cityFilter)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [statusFilter, cityFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-mono text-[#FF4D00]">Division 03 · Delta State Talent Roster</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Verified &amp; Represented Creative Professionals
          </h1>
          <p className="text-base text-[#A1A1AA]">
            THRiLLZ Creative Studio enforces verified screening across Asaba, Warri, Abraka, and
            Ughelli—keeping registered applicants distinct from studio-verified and officially
            represented talent. Availability reflects actual registered talent locations.
          </p>
        </div>
        <Link
          to="/auth/register"
          className="px-5 py-2.5 text-sm font-bold border border-[#FF4D00]/70 text-[#FF4D00] rounded-lg hover:bg-[#FF4D00]/10 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          Apply as Talent
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex flex-wrap gap-2">
          {TALENT_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === f.value
                  ? 'bg-[#FF4D00] text-[#0A0A0A]'
                  : 'bg-[#121212] text-[#A1A1AA] border border-white/10 hover:text-[#FFFFFF]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter talent by Delta State city">
          {CITY_FILTERS.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors whitespace-nowrap ${
                cityFilter === city
                  ? 'bg-white/15 text-[#FFFFFF] border border-[#FF4D00]/60'
                  : 'bg-[#121212] text-[#A1A1AA] border border-white/10 hover:text-[#FFFFFF]'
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
            <div key={i} className="h-64 rounded-xl bg-[#121212] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#121212] border border-white/10 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-[#A1A1AA]">
            No verified talent profiles match this tier and city filter ({cityFilter}) right now.
          </p>
          {cityFilter !== 'All Cities' && (
            <button
              type="button"
              onClick={() => setCityFilter('All Cities')}
              className="px-4 py-2 text-xs font-semibold bg-white/10 text-[#FFFFFF] rounded-lg hover:bg-white/15"
            >
              Show All Delta Cities
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((t) => (
            <Link
              key={t.id}
              to={`/talent/${t.slug}`}
              className="group bg-[#121212] border border-white/10 hover:border-white/25 rounded-xl p-6 flex flex-col justify-between space-y-5 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#181818]">
                  <SafeImage
                    src={t.portraitUrl}
                    alt={t.displayName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-mono text-[#FF4D00] capitalize">
                    {t.representationStatus}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#FFFFFF] group-hover:text-[#FF4D00] truncate">
                    {t.displayName}
                  </h2>
                  <div className="text-xs text-[#A1A1AA]">{t.category}</div>
                </div>
              </div>

              <p className="text-sm text-[#A1A1AA] line-clamp-2 leading-relaxed">{t.bio}</p>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
                  {t.city}, {t.state || 'Delta State'}
                </span>
                <span className="capitalize">{t.availabilityStatus.replace('_', ' ')}</span>
              </div>
            </Link>
          ))}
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
    return <div className="max-w-5xl mx-auto px-6 py-20 text-sm text-[#A1A1AA]">Loading profile…</div>;
  }

  if (!talent) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-bold">Profile Unavailable</h1>
        <p className="text-sm text-[#A1A1AA]">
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
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] hover:text-[#FFFFFF]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to Talent Directory
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 bg-[#121212] border border-white/10 rounded-xl p-8 items-start">
        <div className="md:col-span-4 aspect-square rounded-xl overflow-hidden bg-[#181818]">
          <SafeImage
            src={talent.portraitUrl}
            alt={talent.displayName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 text-[#FF4D00] capitalize">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {talent.representationStatus} Talent
            </span>
            <span className="text-[#A1A1AA]">·</span>
            <span className="text-[#A1A1AA]">{talent.experienceYears} yrs experience</span>
            <span className="text-[#A1A1AA]">·</span>
            <span className="text-[#FFFFFF] capitalize">
              {talent.availabilityStatus.replace('_', ' ')}
            </span>
          </div>

          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">{talent.displayName}</h1>
            <p className="text-sm text-[#A1A1AA] mt-1">
              {talent.category} · {talent.city}, {talent.state || 'Delta State'}, {talent.country}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#FFFFFF]/90 leading-relaxed">{talent.bio}</p>

          <div className="pt-2">
            <div className="text-xs font-mono text-[#A1A1AA] mb-2">Specialisations</div>
            <div className="text-sm text-[#FFFFFF]">{talent.skills.join(' · ')}</div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#A1A1AA]">
              Direct contact details are privacy-protected. Bookings are routed through THRiLLZ
              Talent Desk.
            </p>
            <Link
              to="/contact"
              className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              Request Talent Booking
            </Link>
          </div>
        </div>
      </div>

      {talent.portfolioHighlights.length > 0 && (
        <div className="bg-[#121212] border border-white/10 rounded-xl p-8 space-y-4">
          <h2 className="font-display text-xl font-semibold">Selected Credits</h2>
          <div className="divide-y divide-white/10">
            {talent.portfolioHighlights.map((h) => (
              <div key={h.title} className="py-3 flex items-center justify-between text-sm">
                <span className="font-medium text-[#FFFFFF]">{h.title}</span>
                <span className="text-xs font-mono text-[#A1A1AA] tabular-nums">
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
