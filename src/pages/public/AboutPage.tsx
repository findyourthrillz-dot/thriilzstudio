import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { SafeImage } from '../../components/common/SafeImage';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-mono text-[#FF4D00]">About THRiLLZ Creative Studio</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-balance">
            The Creative Production Division of the THRiLLZ Ecosystem
          </h1>
          <p className="text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
            THRiLLZ Creative Studio (<span className="font-mono text-[#FFFFFF]">studio.thrillz.org</span>)
            operates as the specialised creative production arm of{' '}
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#F59E0B] hover:underline inline-flex items-center gap-1"
            >
              THRiLLZ (thrillz.org)
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            . Built around Delta State’s creative and commercial corridor, we provide brands, venues,
            creators, and storytellers with the production teams, strategy, talent roster, and
            equipment infrastructure required to bring ambitious work to life.
          </p>
          <p className="text-lg font-display font-medium text-[#FFFFFF] pt-2">
            “{BRAND_CONFIG.philosophy}”
          </p>
        </div>
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10 aspect-[4/3]">
          <SafeImage
            src={BRAND_CONFIG.media.heroCinemaSet}
            alt="THRiLLZ Creative Studio production unit"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/10 pt-12">
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">01. Shared Ecosystem</div>
          <h2 className="font-display text-xl font-semibold">Built Within THRiLLZ</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Shares the official THRiLLZ visual system and connects with{' '}
            <span className="font-mono text-[#FFFFFF]">thrillz.org</span> businesses, partners, and
            TRAIL experiences while isolating operational studio workflows under{' '}
            <span className="font-mono text-[#FFFFFF]">studio_*</span> schemas.
          </p>
        </div>
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">02. Geographic Foundation</div>
          <h2 className="font-display text-xl font-semibold">Delta State Launch Corridors</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Grounded in <span className="text-[#FFFFFF]">Delta State, Nigeria</span> (NGN default,
            Africa/Lagos timezone) with phased coverage across{' '}
            <span className="text-[#FFFFFF]">Asaba</span> (Primary Launch),{' '}
            <span className="text-[#FFFFFF]">Warri</span> (Simultaneous Rollout),{' '}
            <span className="text-[#FFFFFF]">Abraka</span>, and{' '}
            <span className="text-[#FFFFFF]">Ughelli</span>.
          </p>
        </div>
        <div className="bg-[#121212] border border-white/10 rounded-xl p-7 space-y-3">
          <div className="text-xs font-mono text-[#FF4D00]">03. Operational Integrity</div>
          <h2 className="font-display text-xl font-semibold">Configurable Service Coverage</h2>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            Talent and equipment availability reflect real registered and approved locations; division
            coverage is actively managed per city without assuming every service sits in every town.
          </p>
        </div>
      </div>

      <div className="bg-[#121212] border border-white/10 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-2xl font-semibold">Ready to scope your next production?</h2>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Explore our five integrated divisions or submit a project brief directly.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border border-white/20 rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            THRiLLZ.org
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <Link
            to="/services"
            className="px-5 py-2.5 text-sm font-medium border border-white/20 rounded-lg hover:bg-white/5 transition-colors whitespace-nowrap"
          >
            View Divisions
          </Link>
          <Link
            to="/contact"
            className="px-5 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] transition-colors whitespace-nowrap"
          >
            Start a Project
          </Link>
        </div>
      </div>
    </div>
  );
}
