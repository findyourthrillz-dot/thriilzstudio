import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { hasPermission, type Permission } from '../../shared/domain';
import { StudioLoadingSlate } from './StudioSloganMotion';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: Permission;
}

export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const { user, loading, onboardingRequired, sessionExpired } = useAuth();
  const location = useLocation();

  if (loading) {
    return <StudioLoadingSlate message="Verifying studio session…" />;
  }

  if (!user && onboardingRequired) {
    return <Navigate to="/auth/onboarding" state={{ from: location.pathname }} replace />;
  }

  if (!user) {
    return (
      <Navigate
        to="/auth/login"
        state={{ from: location.pathname, sessionExpired }}
        replace
      />
    );
  }

  if (requiredPermission && !hasPermission(user.roles, requiredPermission)) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[#121212] border border-[#262626] rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-red-400 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-[#FFFFFF] mb-2">Access Restricted</h1>
          <p className="text-sm text-[#A3A3A3] mb-6 leading-relaxed">
            Your active account role does not hold permission for this workspace section.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="px-4 py-2 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
            >
              Return to Dashboard
            </Link>
            <Link
              to="/"
              className="px-4 py-2 text-sm font-medium border border-[#262626] text-[#FFFFFF] rounded-xl hover:bg-[#1F1F1F] transition-colors whitespace-nowrap"
            >
              Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
