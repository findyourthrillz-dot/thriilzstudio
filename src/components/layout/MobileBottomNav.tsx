import { Link, useLocation } from 'react-router-dom';
import { Camera, Compass, Film, User, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { canAccessAdminConsole } from '../../shared/domain';

export function MobileBottomNav() {
  const { user } = useAuth();
  const location = useLocation();

  const portalTo = user
    ? canAccessAdminConsole(user.roles)
      ? '/admin'
      : '/dashboard'
    : '/auth/login';

  const items = [
    { label: 'Explore', to: '/', icon: Compass, exact: true },
    { label: 'Work', to: '/portfolio', icon: Film, exact: false },
    { label: 'Talent', to: '/talent', icon: Users, exact: false },
    { label: 'Gear', to: '/equipment', icon: Camera, exact: false },
    { label: user ? 'Portal' : 'Account', to: portalTo, icon: User, exact: false },
  ];

  return (
    <nav
      aria-label="Mobile Application Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0A0A0A]/95 backdrop-blur-md border-t border-[#262626]"
    >
      <div className="grid grid-cols-5 h-full">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to) ||
              (item.label === 'Account' && location.pathname.startsWith('/auth'));
          return (
            <Link
              key={item.label}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-[#FF4D00]' : 'text-[#A3A3A3] hover:text-[#FFFFFF]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
