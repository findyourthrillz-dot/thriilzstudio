import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ExternalLink,
  MapPin,
  Menu,
  Plus,
  User,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useAuth } from '../../context/AuthContext';
import { useStudioApp } from '../../context/StudioAppContext';
import { canAccessAdminConsole } from '../../shared/domain';

const CITY_OPTIONS = [
  { city: 'All Delta', label: 'All Delta State' },
  ...DELTA_LAUNCH_CITIES.map((loc) => ({ city: loc.city, label: loc.tierLabel })),
];

export function Navbar() {
  const { user } = useAuth();
  const { selectedCity, setSelectedCity, savedItems, setSavedDrawerOpen, openBriefModal } =
    useStudioApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const cityRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const portalPath = user
    ? canAccessAdminConsole(user.roles)
      ? '/admin'
      : '/dashboard'
    : '/auth/login';
  const portalLabel = user ? 'Portal' : 'Sign In';

  const navItems = [
    { label: 'Explore', to: '/', exact: true },
    { label: 'Services', to: '/services', exact: false },
    { label: 'Work', to: '/portfolio', exact: false },
    { label: 'Talent', to: '/talent', exact: false },
    { label: 'Equipment', to: '/equipment', exact: false },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#262626]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Left: THRiLLZ Brand + Interactive Delta City Switcher (aligned with thrillz.org) */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 group"
            aria-label="THRiLLZ Creative Studio Home"
          >
            <img
              src={BRAND_CONFIG.logos.primarySvgUrl}
              alt="THRiLLZ"
              className="h-5 sm:h-6 w-auto block"
            />
            <span className="hidden sm:inline text-xs font-mono tracking-wide text-[#A3A3A3] border-l border-[#262626] pl-2.5 group-hover:text-[#FFFFFF] transition-colors">
              Studio
            </span>
          </Link>

          <div ref={cityRef} className="relative">
            <button
              type="button"
              onClick={() => setCityOpen((prev) => !prev)}
              aria-expanded={cityOpen}
              aria-label={`Current operating city: ${selectedCity}. Click to switch city`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#121212] border border-[#262626] hover:border-[#FF4D00]/60 text-[#FFFFFF] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
              <span>{selectedCity}</span>
              <ChevronDown className="w-3 h-3 text-[#A3A3A3]" aria-hidden="true" />
            </button>

            {cityOpen && (
              <div
                role="menu"
                aria-label="Select Delta State operating city"
                className="absolute left-0 mt-2 w-60 bg-[#121212] border border-[#262626] rounded-2xl p-1.5 shadow-2xl z-50"
              >
                {CITY_OPTIONS.map((opt) => {
                  const active = selectedCity === opt.city;
                  return (
                    <button
                      key={opt.city}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setSelectedCity(opt.city);
                        setCityOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs transition-colors ${
                        active
                          ? 'bg-[#FF4D00]/15 text-[#FFFFFF]'
                          : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]'
                      }`}
                    >
                      <span className="font-semibold text-[#FFFFFF]">{opt.city}</span>
                      <span className="font-mono text-[10px] text-[#A3A3A3]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center: Clean single-line App Navigation */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium h-full">
          {navItems.map((item) => {
            const active = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`h-full inline-flex items-center whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-[#FF4D00] text-[#FFFFFF]'
                    : 'border-transparent text-[#A3A3A3] hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Functional App Utilities (Saved Shortlist, THRiLLZ.org, Account, Quick Brief) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono text-[#F59E0B] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
          >
            THRiLLZ.org
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setSavedDrawerOpen(true)}
            aria-label={`Open saved shortlist (${savedItems.length} saved)`}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#121212] border border-[#262626] text-[#FFFFFF] hover:border-[#FF4D00]/60 transition-colors shrink-0"
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            {savedItems.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF4D00] text-[#0A0A0A] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {savedItems.length}
              </span>
            )}
          </button>

          <Link
            to={portalPath}
            aria-label={portalLabel}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#121212] border border-[#262626] text-[#FFFFFF] rounded-xl hover:border-[#FF4D00]/60 transition-colors whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-[#A3A3A3]" aria-hidden="true" />
            <span>{portalLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => openBriefModal()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start Project</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close app menu' : 'Open app menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 text-[#FFFFFF] bg-[#121212] border border-[#262626] rounded-xl hover:bg-[#1F1F1F] transition-colors"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Overflow Sheet */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#262626] bg-[#0A0A0A] px-4 py-4 space-y-1.5">
          <Link
            to="/services"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#FFFFFF] hover:bg-[#121212]"
          >
            Studio Divisions
          </Link>
          <Link
            to="/careers"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#FFFFFF] hover:bg-[#121212]"
          >
            Opportunities &amp; Calls
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#A3A3A3] hover:bg-[#121212] hover:text-[#FFFFFF]"
          >
            About THRiLLZ Creative Studio
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#A3A3A3] hover:bg-[#121212] hover:text-[#FFFFFF]"
          >
            Full Project Brief Form
          </Link>
          <a
            href={BRAND_CONFIG.parentUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#F59E0B] hover:bg-[#121212]"
          >
            THRiLLZ UNIVERSE (thrillz.org)
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openBriefModal();
            }}
            className="w-full mt-2 px-4 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl"
          >
            Start a Project
          </button>
        </div>
      )}
    </header>
  );
}
