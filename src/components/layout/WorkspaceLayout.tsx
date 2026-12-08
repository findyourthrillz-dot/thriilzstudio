import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  Camera,
  Check,
  Clapperboard,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useAuth } from '../../context/AuthContext';
import { canAccessAdminConsole, getRoleDisplayLabel, hasPermission } from '../../shared/domain';
import type { NotificationRecord } from '../../shared/types';
import { api } from '../../services/api';

interface WorkspaceLayoutProps {
  title: string;
  breadcrumb: string;
  children: React.ReactNode;
  notifications?: NotificationRecord[];
  onNotificationRead?: (id: string) => void;
}

export function WorkspaceLayout({
  title,
  breadcrumb,
  children,
  notifications = [],
  onNotificationRead,
}: WorkspaceLayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [fetchedNotifications, setFetchedNotifications] = useState<NotificationRecord[]>([]);

  React.useEffect(() => {
    if (notifications && notifications.length > 0) return;
    let active = true;
    api
      .getNotifications()
      .then((res) => {
        if (active) setFetchedNotifications(res.items);
      })
      .catch(() => {
        // ignore if unauthenticated
      });
    return () => {
      active = false;
    };
  }, [notifications]);

  const activeNotifications =
    notifications && notifications.length > 0 ? notifications : fetchedNotifications;

  const isAdmin = canAccessAdminConsole(user?.roles);
  const unreadCount = activeNotifications.filter((n) => !n.read).length;

  const dashboardLinks = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, show: true },
    {
      label: 'Client Portal',
      to: '/dashboard/client',
      icon: Building2,
      show: hasPermission(user?.roles, 'client:projects') || isAdmin,
    },
    {
      label: 'Talent Workspace',
      to: '/dashboard/talent',
      icon: Users,
      show: hasPermission(user?.roles, 'talent:profile'),
    },
    {
      label: 'Crew Schedule',
      to: '/dashboard/crew',
      icon: Clapperboard,
      show: hasPermission(user?.roles, 'crew:assignments'),
    },
    {
      label: 'Vendor Equipment',
      to: '/dashboard/equipment',
      icon: Camera,
      show: hasPermission(user?.roles, 'vendor:equipment'),
    },
    { label: 'Projects', to: '/dashboard/projects', icon: FolderKanban, show: true },
    { label: 'Bookings & Rentals', to: '/dashboard/bookings', icon: Briefcase, show: true },
    { label: 'Opportunities', to: '/dashboard/opportunities', icon: Briefcase, show: true },
    { label: 'Messages', to: '/dashboard/messages', icon: MessageSquare, show: true },
    { label: 'Documents', to: '/dashboard/documents', icon: FileText, show: true },
    { label: 'Account Settings', to: '/dashboard/settings', icon: Settings, show: true },
  ].filter((l) => l.show);

  const adminLinks = isAdmin
    ? [
        { label: 'Admin Overview', to: '/admin', show: true },
        {
          label: 'Clients & CRM',
          to: '/admin/clients',
          show: hasPermission(user?.roles, 'admin:crm'),
        },
        {
          label: 'Talents Screening',
          to: '/admin/talents',
          show: hasPermission(user?.roles, 'admin:talents'),
        },
        {
          label: 'Projects',
          to: '/admin/projects',
          show: hasPermission(user?.roles, 'admin:projects'),
        },
        {
          label: 'Production Ops',
          to: '/admin/production',
          show: hasPermission(user?.roles, 'admin:production'),
        },
        {
          label: 'Equipment & Approvals',
          to: '/admin/equipment',
          show: hasPermission(user?.roles, 'admin:equipment'),
        },
        {
          label: 'Rentals & Bookings',
          to: '/admin/rentals',
          show: hasPermission(user?.roles, 'admin:rentals'),
        },
        {
          label: 'Opportunities',
          to: '/admin/opportunities',
          show: hasPermission(user?.roles, 'admin:opportunities'),
        },
        {
          label: 'Portfolio CMS',
          to: '/admin/content',
          show: hasPermission(user?.roles, 'admin:content'),
        },
        {
          label: 'Finance & Contracts',
          to: '/admin/finance',
          show: hasPermission(user?.roles, 'admin:finance'),
        },
        {
          label: 'Users & Roles',
          to: '/admin/users',
          show: hasPermission(user?.roles, 'admin:users'),
        },
        {
          label: 'Audit Logs',
          to: '/admin/audit-logs',
          show: hasPermission(user?.roles, 'admin:audit'),
        },
        {
          label: 'Studio Settings',
          to: '/admin/settings',
          show: hasPermission(user?.roles, 'admin:console'),
        },
      ].filter((l) => l.show)
    : [];

  async function handleLogout() {
    navigate('/auth/login', { replace: true, state: null });
    await logout();
  }

  async function handleMarkRead(id: string) {
    try {
      await api.markNotificationRead(id);
      setFetchedNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      onNotificationRead?.(id);
    } catch {
      // ignore non-critical error
    }
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#121212] border-r border-[#262626] w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#262626] shrink-0">
        <Link to="/" className="inline-flex items-center gap-2 whitespace-nowrap">
          <img src={BRAND_CONFIG.logos.primarySvgUrl} alt="THRiLLZ" className="h-5 w-auto block" />
          <span className="text-[11px] font-mono text-[#A3A3A3] border-l border-[#262626] pl-2">
            Studio
          </span>
        </Link>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-[#A3A3A3] hover:text-[#FFFFFF]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Operations Workspace
          </p>
          <nav aria-label="Workspace" className="space-y-1">
            {dashboardLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#1F1F1F] text-[#FF4D00] border border-[#262626]'
                      : 'text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {adminLinks.length > 0 && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
              Administration
            </p>
            <nav aria-label="Administration" className="space-y-1">
              {adminLinks.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`block px-3 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#FF4D00] text-[#0A0A0A]'
                        : 'font-medium text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-[#262626] space-y-3 shrink-0">
        <div className="px-1">
          <div className="text-sm font-medium text-[#FFFFFF] truncate">{user?.fullName}</div>
          <div className="text-xs text-[#A3A3A3] truncate">
            {user?.roles.map(getRoleDisplayLabel).join(' · ')}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 text-center px-3 py-1.5 text-xs font-medium border border-[#262626] rounded-lg text-[#FFFFFF] hover:bg-[#1F1F1F] transition-colors"
          >
            Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#262626] rounded-lg text-[#A3A3A3] hover:text-red-300 hover:border-red-500/30 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
        <a
          href={BRAND_CONFIG.parentUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between px-2 py-1 text-[11px] font-mono text-[#F59E0B] hover:text-[#FFFFFF] transition-colors"
        >
          <span>THRiLLZ UNIVERSE</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FFFFFF] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{SidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10">{SidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-[#262626] bg-[#0A0A0A]/95 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open workspace menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#A3A3A3] hover:text-[#FFFFFF] rounded-lg hover:bg-[#1F1F1F]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-mono text-[#A3A3A3] truncate">{breadcrumb}</div>
              <h1 className="text-base font-semibold text-[#FFFFFF] truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 relative shrink-0">
            <button
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((p) => !p)}
              className="relative p-2 text-[#A3A3A3] hover:text-[#FFFFFF] rounded-lg border border-[#262626] hover:bg-[#1F1F1F] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="ml-1.5 text-xs font-mono text-[#FF4D00] tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <Link
              to="/contact"
              className="hidden sm:inline-flex px-3.5 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              New Project Brief
            </Link>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-[#121212] border border-[#262626] rounded-xl shadow-2xl z-50 p-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
                  <span className="text-xs font-semibold text-[#FFFFFF]">
                    Studio Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-[#A3A3A3] hover:text-[#FFFFFF]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#1F1F1F] mt-2">
                  {activeNotifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#A3A3A3]">
                      No notifications yet.
                    </p>
                  ) : (
                    activeNotifications.map((n) => (
                      <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#FFFFFF]">{n.title}</div>
                          <p className="text-xs text-[#A3A3A3] mt-0.5 leading-relaxed">{n.body}</p>
                        </div>
                        {!n.read && (
                          <button
                            type="button"
                            aria-label={`Mark notification '${n.title}' read`}
                            onClick={() => handleMarkRead(n.id)}
                            className="p-1 text-[#FF4D00] hover:bg-[#1F1F1F] rounded shrink-0"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
