import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { THRILLZ_ECOSYSTEM_CONFIG } from '../../config/ecosystem';

export function Footer() {
  return (
    <footer className="border-t border-[#262626] bg-[#0A0A0A] text-[#A3A3A3] pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#1F1F1F]">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={BRAND_CONFIG.logos.primarySvgUrl}
              alt="THRiLLZ"
              className="h-5 w-auto block"
            />
            <span className="text-xs font-mono text-[#FFFFFF] border-l border-[#262626] pl-3">
              Creative Studio
            </span>
            <span className="text-[#262626]" aria-hidden="true">
              ·
            </span>
            <span className="font-display text-xs font-bold tracking-wide text-[#FFFFFF]">
              EVERY THRILL <span className="text-[#FF4D00]">NEEDS A DEAL</span>
              <span className="text-[#FFB703]">.</span>
            </span>
          </div>
          <p className="text-xs text-[#A3A3A3]">
            The Creative Arm of{' '}
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#FFFFFF] hover:text-[#FF4D00]"
            >
              THRiLLZ UNIVERSE
            </a>{' '}
            (THRiLLZ — {BRAND_CONFIG.parentSlogan}) · Delta State, Nigeria
          </p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
          <nav aria-label="Footer Application Links" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/services" className="hover:text-[#FFFFFF] transition-colors">
              Divisions
            </Link>
            <Link to="/portfolio" className="hover:text-[#FFFFFF] transition-colors">
              Work
            </Link>
            <Link to="/talent" className="hover:text-[#FFFFFF] transition-colors">
              Talent
            </Link>
            <Link to="/equipment" className="hover:text-[#FFFFFF] transition-colors">
              Equipment
            </Link>
            <Link to="/careers" className="hover:text-[#FFFFFF] transition-colors">
              Calls &amp; Careers
            </Link>
            <Link to="/about" className="hover:text-[#FFFFFF] transition-colors">
              About
            </Link>
            <Link to="/contact" className="hover:text-[#FFFFFF] transition-colors">
              Project Desk
            </Link>
            {THRILLZ_ECOSYSTEM_CONFIG.parentNavigationLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                title={link.description}
                className="inline-flex items-center gap-1 text-[#F59E0B] hover:text-[#FFFFFF] transition-colors"
              >
                <span>{link.label}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ))}
          </nav>

          <div className="font-mono text-[11px] text-[#A3A3A3] shrink-0">
            {BRAND_CONFIG.domain} · {BRAND_CONFIG.contactEmail}
          </div>
        </div>
      </div>
    </footer>
  );
}
