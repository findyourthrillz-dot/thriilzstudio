import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ExternalLink, Menu, X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useAuth } from '../../context/AuthContext';
import { canAccessAdminConsole } from '../../shared/domain';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalPath = user
    ? canAccessAdminConsole(user.roles)
      ? '/admin'
      : '/dashboard'
    : '/auth/login';
  const portalLabel = user ? 'Portal' : 'Sign In';

  const navItems = [
    { label: 'Services', to: '/services' },
    { label: 'Work', to: '/portfolio' },
    { label: 'Talent', to: '/talent' },
    { label: 'Equipment', to: '/equipment' },
    { label: portalLabel, to: portalPath },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Official THRiLLZ master logo + Studio label */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          aria-label="THRiLLZ Creative Studio Home"
        >
          <img
            src={BRAND_CONFIG.logos.primarySvgUrl}
            alt="THRiLLZ"
            className="h-6 w-auto block"
          />
          <span className="text-xs font-mono tracking-wide text-[#A1A1AA] border-l border-white/15 pl-2.5 group-hover:text-[#FFFFFF] transition-colors">
            Creative Studio
          </span>
        </Link>

        {/* Zone 2: Concise single-line nav links + THRiLLZ ecosystem return link */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to !== '/' && location.pathname.startsWith(item.to));
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#FF4D00]'
                    : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-mono text-[#F59E0B] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0 border-l border-white/15 pl-5"
          >
            THRiLLZ.org
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/contact"
            className="hidden sm:inline-flex px-4 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] transition-colors whitespace-nowrap shrink-0"
          >
            Start a Project
          </Link>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#FFFFFF] hover:bg-white/10 rounded-lg transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0A0A0A] px-6 py-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 text-sm font-medium text-[#FFFFFF] hover:text-[#FF4D00]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-[#A1A1AA] hover:text-[#FFFFFF]"
          >
            About Studio
          </Link>
          <Link
            to="/careers"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-[#A1A1AA] hover:text-[#FFFFFF]"
          >
            Opportunities & Careers
          </Link>
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 py-2.5 text-sm font-medium text-[#F59E0B] hover:text-[#FFFFFF]"
          >
            THRiLLZ Ecosystem (thrillz.org)
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="block mt-3 text-center px-4 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg"
          >
            Start a Project
          </Link>
        </div>
      )}
    </header>
  );
}
