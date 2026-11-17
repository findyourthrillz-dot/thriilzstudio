import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { THRILLZ_ECOSYSTEM_CONFIG } from '../../config/ecosystem';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0A0A0A] text-[#A1A1AA]">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_CONFIG.logos.primarySvgUrl}
                alt="THRiLLZ"
                className="h-6 w-auto block"
              />
              <span className="text-xs font-mono text-[#FFFFFF] border-l border-white/15 pl-3">
                Creative Studio
              </span>
            </div>
            <p className="text-sm leading-relaxed max-w-md text-[#A1A1AA]">
              The creative production division within the{' '}
              <a
                href={BRAND_CONFIG.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[#FFFFFF] underline underline-offset-4 hover:text-[#FF4D00]"
              >
                {BRAND_CONFIG.masterBrand}
              </a>{' '}
              ecosystem — “{BRAND_CONFIG.ecosystemTagline}.” Operating across{' '}
              <span className="text-[#FFFFFF]">Asaba, Warri, Abraka, and Ughelli</span> in Delta
              State, Nigeria.
            </p>
            <div className="text-xs font-mono text-zinc-400 space-y-1 pt-2">
              <p>{BRAND_CONFIG.headquarters}</p>
              <p>
                {BRAND_CONFIG.contactEmail} · {BRAND_CONFIG.ecosystemSupportEmail}
              </p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-[#FFFFFF] tracking-wide">Divisions</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/services/production" className="hover:text-[#FFFFFF] transition-colors">
                  01. Production & Entertainment
                </Link>
              </li>
              <li>
                <Link
                  to="/services/creative-strategy"
                  className="hover:text-[#FFFFFF] transition-colors"
                >
                  02. Creative Media & Strategy
                </Link>
              </li>
              <li>
                <Link to="/services/talent" className="hover:text-[#FFFFFF] transition-colors">
                  03. Talent Representation
                </Link>
              </li>
              <li>
                <Link to="/services/equipment" className="hover:text-[#FFFFFF] transition-colors">
                  04. Equipment & Resources
                </Link>
              </li>
              <li>
                <Link to="/services/experiences" className="hover:text-[#FFFFFF] transition-colors">
                  05. Experiences & Activations
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-[#FFFFFF] tracking-wide">Studio</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-[#FFFFFF] transition-colors">
                  About Studio
                </Link>
              </li>
              <li>
                <Link to="/portfolio" className="hover:text-[#FFFFFF] transition-colors">
                  Selected Work
                </Link>
              </li>
              <li>
                <Link to="/talent" className="hover:text-[#FFFFFF] transition-colors">
                  Talent Roster
                </Link>
              </li>
              <li>
                <Link to="/equipment" className="hover:text-[#FFFFFF] transition-colors">
                  Equipment Vault
                </Link>
              </li>
              <li>
                <Link to="/careers" className="hover:text-[#FFFFFF] transition-colors">
                  Careers & Calls
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold text-[#FFFFFF] tracking-wide">
              THRiLLZ Ecosystem
            </h3>
            <ul className="space-y-2 text-sm">
              {THRILLZ_ECOSYSTEM_CONFIG.parentNavigationLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#FF4D00] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </li>
              ))}
              <li>
                <Link to="/auth/login" className="hover:text-[#FFFFFF] transition-colors">
                  Studio Portal Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <p>
            © {new Date().getFullYear()} {BRAND_CONFIG.studioName} · A division of{' '}
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[#FFFFFF] hover:text-[#FF4D00]"
            >
              {BRAND_CONFIG.masterBrand}
            </a>
            .
          </p>
          <p className="font-mono">
            {BRAND_CONFIG.domain} · Delta State, Nigeria · {BRAND_CONFIG.defaultCurrency} ·{' '}
            {BRAND_CONFIG.defaultTimezone}
          </p>
        </div>
      </div>
    </footer>
  );
}
