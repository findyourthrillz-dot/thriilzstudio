import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { SafeImage } from '../../components/common/SafeImage';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-mono text-[#FFB703]">
            About THRiLLZ Creative Studio · {BRAND_CONFIG.studioSlogan}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            Every Thrill <span className="text-[#FF4D00]">Needs a Deal</span>
            <span className="text-[#FFB703]">.</span>
          </h1>
          <p className="text-base text-[#FFFFFF]/90 leading-relaxed max-w-2xl">
            {BRAND_CONFIG.supportingStatement}
          </p>
          <p className="text-sm text-[#A3A3A3] leading-relaxed max-w-2xl">
            <span className="text-[#FFFFFF] font-medium">THRiLLZ Creative Studio</span> (
            <span className="font-mono text-[#FFFFFF]">studio.thrillz.org</span>) —{' '}
            <span className="text-[#FFFFFF]">{BRAND_CONFIG.studioRole}</span> — connects directly
            with{' '}
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#F59E0B] hover:underline inline-flex items-center gap-1"
            >
              THRiLLZ (thrillz.org)
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            , our parent lifestyle and experiences platform ({BRAND_CONFIG.parentSlogan}). Every
            idea, brand, campaign, and story receives uncompromising creative treatment across Delta
            State and beyond.
          </p>
          <p className="text-sm font-display font-medium text-[#FFFFFF]/80 pt-2">
            “{BRAND_CONFIG.philosophy}”
          </p>
        </div>
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#262626] aspect-[4/3]">
          <SafeImage
            src={BRAND_CONFIG.media.heroCinemaSet}
            alt="THRiLLZ Creative Studio production unit"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#262626] pt-12">
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">01. Brand Architecture</div>
          <h2 className="font-display text-xl font-semibold">THRiLLZ Brand Family</h2>
          <ul className="space-y-2 text-xs text-[#A3A3A3] leading-relaxed">
            <li>
              <span className="text-[#FFFFFF] font-semibold">THRiLLZ</span> —{' '}
              <span className="text-[#F59E0B] font-mono">{BRAND_CONFIG.parentSlogan}</span>{' '}
              (Parent lifestyle &amp; discovery ecosystem)
            </li>
            <li>
              <span className="text-[#FFFFFF] font-semibold">TRAIL</span> —{' '}
              <span className="text-[#F59E0B] font-mono">{BRAND_CONFIG.trailSlogan}</span>{' '}
              (Experience footprints, verified check-ins &amp; memory archive)
            </li>
            <li>
              <span className="text-[#FFFFFF] font-semibold">THRiLLZ Creative Studio</span> —{' '}
              <span className="text-[#FF4D00] font-mono">{BRAND_CONFIG.studioSlogan}</span>{' '}
              (Creative production &amp; services arm)
            </li>
          </ul>
        </div>
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">02. Geographic Foundation</div>
          <h2 className="font-display text-xl font-semibold">Delta State Launch Corridors</h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            Grounded in <span className="text-[#FFFFFF]">Delta State, Nigeria</span> (NGN default,
            Africa/Lagos timezone) with phased coverage across{' '}
            <span className="text-[#FFFFFF]">Asaba</span> (Primary Launch),{' '}
            <span className="text-[#FFFFFF]">Warri</span> (Simultaneous Rollout),{' '}
            <span className="text-[#FFFFFF]">Abraka</span>, and{' '}
            <span className="text-[#FFFFFF]">Ughelli</span>.
          </p>
        </div>
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">03. Operational Integrity</div>
          <h2 className="font-display text-xl font-semibold">Configurable Service Coverage</h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            Talent and equipment availability reflect real registered and approved locations; division
            coverage is actively managed per city without assuming every service sits in every town.
          </p>
        </div>
      </div>

      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-2xl font-semibold">Ready to scope your next production?</h2>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Explore our five integrated divisions or submit a project brief directly.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border border-[#262626] rounded-xl hover:bg-[#1F1F1F] transition-colors whitespace-nowrap"
          >
            THRiLLZ.org
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <Link
            to="/services"
            className="px-5 py-2.5 text-sm font-medium border border-[#262626] rounded-xl hover:bg-[#1F1F1F] transition-colors whitespace-nowrap"
          >
            View Divisions
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
          >
            Start a Project
          </Link>
        </div>
      </div>
    </div>
  );
}
