import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import type { PortfolioProject } from '../../shared/types';
import { SafeImage } from '../../components/common/SafeImage';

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
  const [items, setItems] = useState<PortfolioProject[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getPortfolio(category)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-10">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-mono text-[#FF4D00]">Selected Work</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
          Production Archive & Case Studies
        </h1>
        <p className="text-base text-[#A1A1AA]">
          Commercial films, music visuals, strategic campaigns, documentaries, and live brand
          activations produced across Asaba, Warri, Abraka, and Ughelli by THRiLLZ Creative Studio.
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-white/10">
        {PORTFOLIO_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'bg-[#FF4D00] text-[#0A0A0A]'
                : 'bg-[#121212] text-[#A1A1AA] border border-white/10 hover:text-[#FFFFFF]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#121212] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-[#121212] border border-white/10 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-[#FFFFFF]">
            No published works in “{category}” yet.
          </p>
          <button
            type="button"
            onClick={() => setCategory('All')}
            className="px-4 py-2 text-xs font-semibold bg-white/10 rounded-lg hover:bg-white/15"
          >
            Show All Productions
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <Link
              key={item.id}
              to={`/portfolio/${item.slug}`}
              className="group bg-[#121212] border border-white/10 hover:border-white/25 rounded-xl overflow-hidden flex flex-col transition-colors"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#181818]">
                <SafeImage
                  src={item.coverImage}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-[#A1A1AA] mb-2">
                    {item.category} · {item.year} · {item.location}
                  </div>
                  <h2 className="font-display text-xl font-semibold group-hover:text-[#FF4D00] transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#A1A1AA] mt-2 line-clamp-2">{item.summary}</p>
                </div>
                <div className="pt-3 border-t border-white/10 text-xs font-mono text-zinc-400">
                  Client: {item.clientName}
                </div>
              </div>
            </Link>
          ))}
        </div>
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
    return <div className="max-w-7xl mx-auto px-6 py-20 text-sm text-[#A1A1AA]">Loading case study…</div>;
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
        className="inline-flex items-center gap-2 text-xs font-mono text-[#A1A1AA] hover:text-[#FFFFFF]"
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
        <p className="text-lg text-[#A1A1AA] max-w-3xl leading-relaxed">{item.summary}</p>
      </div>

      <div className="aspect-[16/9] rounded-xl overflow-hidden border border-white/10 bg-[#121212]">
        <SafeImage src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Production Brief & Challenge</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.challenge}</p>
        </div>
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Studio Execution</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.execution}</p>
        </div>
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <h2 className="text-xs font-mono text-[#FF4D00]">Measured Outcomes</h2>
          <ul className="space-y-2 text-sm text-[#FFFFFF]">
            {item.outcomeMetrics.map((m) => (
              <li key={m} className="border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
                {m}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#121212] border border-white/10 rounded-xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-mono text-[#A1A1AA]">Client & Production Credits</div>
          <div className="text-sm text-[#FFFFFF]">
            Client: <span className="font-semibold">{item.clientName}</span> ·{' '}
            {item.credits.map((c) => `${c.role}: ${c.name}`).join(' · ')}
          </div>
        </div>
        <Link
          to="/contact"
          className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] transition-colors whitespace-nowrap shrink-0"
        >
          Commission Similar Work
        </Link>
      </div>
    </div>
  );
}
