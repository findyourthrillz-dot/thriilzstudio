import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { api } from '../../services/api';
import { BRAND_CONFIG } from '../../config/brand';
import { useStudioApp } from '../../context/StudioAppContext';
import type { PortfolioProject } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';
import { ShowreelSlateSequence } from '../../components/common/StudioSloganMotion';

const PORTFOLIO_CATEGORIES = [
  'All',
  'Commercials',
  'Video Projects',
  'Campaigns',
  'Documentaries',
  'Brand Activations',
  'Original Productions',
  'Photography',
  'Events',
];

export function PortfolioPage() {
  const { selectedCity, setSelectedCity, isSaved, toggleSaved, openBriefModal } = useStudioApp();
  const [items, setItems] = useState<PortfolioProject[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getPortfolio(category, undefined, selectedCity === 'All Delta' ? undefined : selectedCity)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [category, selectedCity]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-mono text-[#FFB703]">
            Selected Work · {BRAND_CONFIG.studioSlogan}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            Production Archive &amp; Case Studies
            {selectedCity !== 'All Delta' ? ` · ${selectedCity}` : ''}
          </h1>
          <p className="text-sm sm:text-base text-[#A3A3A3] leading-relaxed">
            {BRAND_CONFIG.supportingStatement} Produced across Asaba, Warri, Abraka, and Ughelli
            by THRiLLZ Creative Studio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openBriefModal({ division: 'production' })}
          className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap self-start"
        >
          Commission a Production
        </button>
      </div>

      {/* Segmented Category Filter Bar */}
      <div className="pb-4 border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#121212] border border-[#262626] p-1.5 rounded-xl">
          {PORTFOLIO_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#FF4D00] text-[#0A0A0A]'
                  : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {selectedCity !== 'All Delta' && (
          <button
            type="button"
            onClick={() => setSelectedCity('All Delta')}
            className="text-xs font-mono text-[#FF4D00] hover:underline"
          >
            City: {selectedCity} (Show All Delta)
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#121212] border border-[#262626] rounded-2xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-[#FFFFFF]">
            No published works match “{category}”
            {selectedCity !== 'All Delta' ? ` in ${selectedCity}` : ''}.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setSelectedCity('All Delta');
            }}
            className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] rounded-xl hover:bg-[#262626]"
          >
            Show All Productions
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const saved = isSaved('portfolio', item.id);
            return (
              <div
                key={item.id}
                className="group relative bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 rounded-2xl overflow-hidden flex flex-col transition-colors"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#181818]">
                  <Link to={`/portfolio/${item.slug}`} className="block w-full h-full">
                    <SafeImage
                      src={item.coverImage}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </Link>
                  <button
                    type="button"
                    aria-label={
                      saved
                        ? `Remove ${item.title} from shortlist`
                        : `Save ${item.title} to shortlist`
                    }
                    aria-pressed={saved}
                    onClick={() =>
                      toggleSaved({
                        kind: 'portfolio',
                        id: item.id,
                        slug: item.slug,
                        title: item.title,
                        subtitle: `${item.category} · ${item.location}`,
                        imageUrl: item.coverImage,
                        route: `/portfolio/${item.slug}`,
                      })
                    }
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-sm transition-colors ${
                      saved
                        ? 'bg-[#FF4D00] border-[#FF4D00] text-[#0A0A0A]'
                        : 'bg-[#0A0A0A]/80 border-[#262626] text-[#FFFFFF] hover:border-[#FF4D00]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                  </button>
                </div>
                <Link
                  to={`/portfolio/${item.slug}`}
                  className="p-5 flex-1 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="text-xs text-[#A3A3A3] mb-1.5">
                      {item.category} · {item.year} · {item.location}
                    </div>
                    <h2 className="font-display text-lg font-semibold group-hover:text-[#FF4D00] transition-colors">
                      {item.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#A3A3A3] mt-2 line-clamp-2">{item.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-[#1F1F1F] text-xs font-mono text-[#A3A3A3]">
                    Client: {item.clientName}
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {!loading && items.length > 0 && (
        <ShowreelSlateSequence
          mode="opening"
          kicker={`${items.length} Published Case Studies`}
          action={
            <Link
              to="/contact"
              className="inline-block px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              Start a Project
            </Link>
          }
        />
      )}
    </div>
  );
}

export function PortfolioDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<PortfolioProject | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getPortfolioBySlug(slug)
      .then((res) => setItem(res.item))
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-6 py-20 text-sm text-[#A3A3A3]">Loading case study…</div>;
  }

  if (!item) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 space-y-4">
        <h1 className="font-display text-3xl font-bold">Case Study Not Found</h1>
        <Link to="/portfolio" className="text-sm text-[#FF4D00] hover:underline">
          Return to Portfolio
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-14 space-y-12">
      <Link
        to="/portfolio"
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A3A3A3] hover:text-[#FFFFFF]"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Back to Selected Work
      </Link>

      <div className="space-y-4">
        <div className="text-xs font-mono text-[#FF4D00]">
          {item.category} · {item.year} · {item.location}
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
          {item.title}
        </h1>
        <p className="text-lg text-[#A3A3A3] max-w-3xl leading-relaxed">{item.summary}</p>
      </div>

      <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#262626] bg-[#121212]">
        <SafeImage src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Production Brief &amp; Challenge</h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">{item.challenge}</p>
        </div>
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Studio Execution</h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">{item.execution}</p>
        </div>
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Measured Outcomes</h2>
          <ul className="space-y-2 text-sm text-[#FFFFFF]">
            {item.outcomeMetrics.map((m) => (
              <li key={m} className="border-b border-[#1F1F1F] pb-2 last:border-b-0 last:pb-0">
                {m}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-2">
        <div className="text-xs font-mono text-[#A3A3A3]">Client &amp; Production Credits</div>
        <div className="text-sm text-[#FFFFFF]">
          Client: <span className="font-semibold">{item.clientName}</span> ·{' '}
          {item.credits.map((c) => `${c.role}: ${c.name}`).join(' · ')}
        </div>
      </div>

      <ShowreelSlateSequence
        mode="closing"
        kicker={`${item.category} · ${item.year} · ${item.location}`}
        subtitle={`Produced by THRiLLZ Creative Studio for ${item.clientName}. ${BRAND_CONFIG.supportingStatement}`}
        action={
          <Link
            to="/contact"
            className="inline-block px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
          >
            Commission Similar Work
          </Link>
        }
      />
    </div>
  );
}
