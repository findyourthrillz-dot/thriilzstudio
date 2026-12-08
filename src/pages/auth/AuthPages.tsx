import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, ExternalLink, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import {
  DEFAULT_LAUNCH_CITY,
  DEFAULT_LAUNCH_STATE,
  canAccessAdminConsole,
} from '../../shared/domain';
import type { UserRole } from '../../shared/types';

const LAUNCH_CITY_NAMES = DELTA_LAUNCH_CITIES.map((c) => c.city);

function SupabaseUnconfiguredNotice() {
  return (
    <div
      role="status"
      className="p-4 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-xs text-[#FCD34D] space-y-1.5 leading-relaxed"
    >
      <div className="font-semibold text-[#F59E0B]">Supabase Auth Environment Pending</div>
      <p>
        Configure <code className="font-mono">VITE_SUPABASE_URL</code>,{' '}
        <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>,{' '}
        <code className="font-mono">SUPABASE_URL</code>, and{' '}
        <code className="font-mono">SUPABASE_ANON_KEY</code> from the shared THRiLLZ Supabase
        project to activate live sign-in, registration, and password recovery.
      </p>
    </div>
  );
}

export function LoginPage() {
  const {
    user,
    onboardingRequired,
    supabaseConfigured,
    sessionExpired,
    clearSessionExpired,
    login,
    resendVerificationEmail,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [showResend, setShowResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const stateObj = location.state as { from?: string; sessionExpired?: boolean } | null;
  const from = stateObj?.from;
  const showExpiredBanner = sessionExpired || Boolean(stateObj?.sessionExpired);

  if (user) {
    return <Navigate to={canAccessAdminConsole(user.roles) ? '/admin' : '/dashboard'} replace />;
  }
  if (onboardingRequired) {
    return <Navigate to="/auth/onboarding" state={{ from }} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setShowResend(false);
    clearSessionExpired();
    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.onboardingRequired || !result.user) {
        navigate('/auth/onboarding', { state: { from }, replace: true });
        return;
      }
      if (from && (!canAccessAdminConsole(result.user.roles) || from.startsWith('/admin'))) {
        navigate(from, { replace: true });
      } else if (canAccessAdminConsole(result.user.roles)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in failed.';
      setError(message);
      if (message.toLowerCase().includes('not been confirmed')) {
        setShowResend(true);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) return;
    setResending(true);
    setError('');
    setInfo('');
    try {
      await resendVerificationEmail(email.trim());
      setInfo(`Verification email re-sent to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-6 bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Shared THRiLLZ Auth</p>
          <h1 className="font-display text-3xl font-bold">Sign In to THRiLLZ Studio</h1>
          <p className="text-sm text-[#A3A3A3]">
            Use your THRiLLZ or Creative Studio email credentials to access client projects,
            talent opportunities, crew call sheets, rentals, or Delta State studio operations.
          </p>
        </div>

        {!supabaseConfigured && <SupabaseUnconfiguredNotice />}

        {showExpiredBanner && !error && (
          <div
            role="status"
            className="p-3.5 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-sm text-[#FCD34D]"
          >
            Your previous session expired. Please sign in again to continue.
          </div>
        )}

        {info && (
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300 space-y-2">
            <p>{error}</p>
            {showResend && (
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resending}
                className="text-xs font-semibold text-[#FF4D00] hover:underline disabled:opacity-50"
              >
                {resending ? 'Sending verification link…' : 'Resend verification email'}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-pass" className="block text-xs font-medium text-[#A3A3A3]">
                Password
              </label>
              <Link
                to="/auth/forgot-password"
                className="text-xs text-[#FF4D00] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="login-pass"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-[#A3A3A3] pt-2 border-t border-[#262626]">
          Need an account?{' '}
          <Link to="/auth/register" className="text-[#FF4D00] hover:underline">
            Register as Client, Talent, Crew or Partner
          </Link>
        </p>
      </div>

      <div className="lg:col-span-6 relative overflow-hidden bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,77,0,0.08),transparent_60%)]"
        />
        <div className="relative space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono text-[#FF4D00]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>THRiLLZ UNIVERSE Identity</span>
          </div>
          <h2 className="font-display text-xl font-semibold">
            One THRiLLZ Account, Dedicated Studio Permissions
          </h2>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            <strong className="text-[#FFFFFF]">studio.thrillz.org</strong> authenticates directly
            against the shared THRiLLZ Supabase Auth identity layer while maintaining strict role
            isolation for creative operations across Asaba, Warri, Abraka, and Ughelli.
          </p>
          <ul className="space-y-3 text-xs text-[#A3A3A3] border-t border-[#262626] pt-4 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="text-[#FF4D00] font-mono mt-0.5">01</span>
              <span>
                Existing <strong className="text-[#FFFFFF]">thrillz.org</strong> members can sign in
                with their THRiLLZ email and password, then confirm their Studio workspace role on
                first visit.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-[#FF4D00] font-mono mt-0.5">02</span>
              <span>
                A THRiLLZ account never automatically grants Studio Admin, Production Manager, or
                Represented Talent privileges — official representation and staff permissions remain
                strictly admin-approved.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-[#FF4D00] font-mono mt-0.5">03</span>
              <span>
                Every protected API request validates your Supabase session server-side before
                authorizing Studio resources.
              </span>
            </li>
          </ul>
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#262626]">
            <a
              href={BRAND_CONFIG.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F59E0B] hover:underline"
            >
              THRiLLZ — {BRAND_CONFIG.parentSlogan} (thrillz.org)
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <span className="text-[11px] font-display font-semibold text-[#FFB703]">
              Studio: {BRAND_CONFIG.studioSlogan}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { user, onboardingRequired, supabaseConfigured, register, resendVerificationEmail } =
    useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCityOption, setSelectedCityOption] = useState(DEFAULT_LAUNCH_CITY);
  const [customCity, setCustomCity] = useState('');
  const [stateName, setStateName] = useState(DEFAULT_LAUNCH_STATE);
  const [country, setCountry] = useState('Nigeria');
  const [organisationName, setOrganisationName] = useState('');
  const [accountType, setAccountType] = useState<UserRole>('client');
  const [talentCategory, setTalentCategory] = useState('Actor / Performer');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  if (user) {
    return <Navigate to={canAccessAdminConsole(user.roles) ? '/admin' : '/dashboard'} replace />;
  }
  if (onboardingRequired) {
    return <Navigate to="/auth/onboarding" replace />;
  }

  const effectiveCity =
    selectedCityOption === 'Other' ? customCity.trim() || DEFAULT_LAUNCH_CITY : selectedCityOption;

  function handleCitySelect(nextOption: string) {
    setSelectedCityOption(nextOption);
    if (LAUNCH_CITY_NAMES.includes(nextOption)) {
      setStateName(DEFAULT_LAUNCH_STATE);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await register({
        fullName,
        email,
        phone,
        city: effectiveCity,
        state: stateName,
        country,
        organisationName,
        accountType,
        talentCategory,
        password,
      });
      if (result.requiresEmailVerification) {
        setVerificationEmail(result.email);
        return;
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!verificationEmail) return;
    setResending(true);
    setError('');
    setInfo('');
    try {
      await resendVerificationEmail(verificationEmail);
      setInfo(`A fresh verification email has been sent to ${verificationEmail}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  }

  if (verificationEmail) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16">
        <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-5">
          <div className="w-11 h-11 rounded-lg bg-[#FF4D00]/15 border border-[#FF4D00]/30 flex items-center justify-center text-[#FF4D00]">
            <MailCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#FF4D00]">Email Verification Required</p>
            <h1 className="font-display text-2xl font-bold">Confirm Your Email Address</h1>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              We sent a THRiLLZ verification link to{' '}
              <span className="font-mono text-[#FFFFFF]">{verificationEmail}</span>. Open the link
              in your inbox to verify your account and activate your Studio workspace.
            </p>
          </div>
          {info && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
              {info}
            </div>
          )}
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/auth/login"
              className="px-4 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
            >
              Go to Sign In
            </Link>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="px-4 py-2.5 text-sm font-medium border border-[#262626] rounded-xl hover:bg-[#1F1F1F] disabled:opacity-50 transition-colors"
            >
              {resending ? 'Sending…' : 'Resend Verification Email'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Delta State Studio Onboarding</p>
          <h1 className="font-display text-3xl font-bold">Create THRiLLZ Studio Account</h1>
          <p className="text-sm text-[#A3A3A3]">
            Register via shared THRiLLZ Supabase Auth as a client, creative talent, production crew
            member, or equipment partner across Asaba, Warri, Abraka, and Ughelli. Official
            representation and admin roles require internal approval.
          </p>
        </div>

        {!supabaseConfigured && <SupabaseUnconfiguredNotice />}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-role" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Account Type *
            </label>
            <select
              id="reg-role"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            >
              <option value="client">Client / Brand Representative</option>
              <option value="registered_talent">Talent Applicant (Pending Verification)</option>
              <option value="independent_creative">Independent Creative Professional</option>
              <option value="crew_member">Production Crew Member</option>
              <option value="equipment_vendor">Equipment Owner / Rental Partner</option>
            </select>
          </div>

          {(accountType === 'registered_talent' || accountType === 'independent_creative') && (
            <div>
              <label htmlFor="reg-cat" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Primary Creative Discipline
              </label>
              <input
                id="reg-cat"
                type="text"
                value={talentCategory}
                onChange={(e) => setTalentCategory(e.target.value)}
                placeholder="Actor, Musician, Director, Model, Photographer..."
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Phone (NG / Intl) *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 123 4567"
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-org" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Organisation / Studio Name
              </label>
              <input
                id="reg-org"
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="reg-city" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Launch City *
              </label>
              <select
                id="reg-city"
                value={selectedCityOption}
                onChange={(e) => handleCitySelect(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              >
                {DELTA_LAUNCH_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} ({c.tierLabel})
                  </option>
                ))}
                <option value="Other">Other City</option>
              </select>
            </div>
            <div>
              <label htmlFor="reg-state" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                State / Region
              </label>
              <input
                id="reg-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-country" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Country
              </label>
              <input
                id="reg-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          {selectedCityOption === 'Other' && (
            <div>
              <label htmlFor="reg-custom-city" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Specify City *
              </label>
              <input
                id="reg-custom-city"
                type="text"
                required
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                placeholder="e.g. Sapele, Benin City, Abuja, Lagos..."
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pass" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Password (minimum 8 characters) *
              </label>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-pass-confirm" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Confirm Password *
              </label>
              <input
                id="reg-pass-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#A3A3A3] pt-2 border-t border-[#262626]">
          Already registered on THRiLLZ or Creative Studio?{' '}
          <Link to="/auth/login" className="text-[#FF4D00] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}

export function StudioOnboardingPage() {
  const { user, loading, onboardingRequired, authIdentity, completeOnboarding, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [fullName, setFullName] = useState(authIdentity?.fullName || '');
  const [phone, setPhone] = useState('');
  const [selectedCityOption, setSelectedCityOption] = useState(DEFAULT_LAUNCH_CITY);
  const [customCity, setCustomCity] = useState('');
  const [stateName, setStateName] = useState(DEFAULT_LAUNCH_STATE);
  const [country, setCountry] = useState('Nigeria');
  const [organisationName, setOrganisationName] = useState('');
  const [accountType, setAccountType] = useState<UserRole>('client');
  const [talentCategory, setTalentCategory] = useState('Actor / Performer');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authIdentity?.fullName && !fullName) {
      setFullName(authIdentity.fullName);
    }
  }, [authIdentity?.fullName, fullName]);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center text-sm font-mono text-[#A3A3A3]">
        Checking THRiLLZ authentication state…
      </div>
    );
  }

  if (user) {
    return <Navigate to={canAccessAdminConsole(user.roles) ? '/admin' : '/dashboard'} replace />;
  }

  if (!onboardingRequired && !authIdentity) {
    return <Navigate to="/auth/login" replace />;
  }

  const effectiveCity =
    selectedCityOption === 'Other' ? customCity.trim() || DEFAULT_LAUNCH_CITY : selectedCityOption;
  const from = (location.state as { from?: string } | null)?.from;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await completeOnboarding({
        fullName,
        phone,
        city: effectiveCity,
        state: stateName,
        country,
        organisationName,
        accountType,
        talentCategory,
      });
      navigate(from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete Studio onboarding.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Shared THRiLLZ Identity Verified</p>
          <h1 className="font-display text-3xl font-bold">Complete Your Studio Profile</h1>
          <p className="text-sm text-[#A3A3A3] leading-relaxed">
            You are signed in via THRiLLZ as{' '}
            <span className="font-mono text-[#FFFFFF]">{authIdentity?.email}</span>. Select your
            Creative Studio workspace role below to provision your Studio profile.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="onb-role" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Studio Workspace Role *
            </label>
            <select
              id="onb-role"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            >
              <option value="client">Client / Brand Representative</option>
              <option value="registered_talent">Talent Applicant (Pending Verification)</option>
              <option value="independent_creative">Independent Creative Professional</option>
              <option value="crew_member">Production Crew Member</option>
              <option value="equipment_vendor">Equipment Owner / Rental Partner</option>
            </select>
          </div>

          {(accountType === 'registered_talent' || accountType === 'independent_creative') && (
            <div>
              <label htmlFor="onb-cat" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Primary Creative Discipline
              </label>
              <input
                id="onb-cat"
                type="text"
                value={talentCategory}
                onChange={(e) => setTalentCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="onb-name" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Full Name *
              </label>
              <input
                id="onb-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="onb-phone" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Phone (NG / Intl) *
              </label>
              <input
                id="onb-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 123 4567"
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="onb-city" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                City *
              </label>
              <select
                id="onb-city"
                value={selectedCityOption}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedCityOption(val);
                  if (LAUNCH_CITY_NAMES.includes(val)) setStateName(DEFAULT_LAUNCH_STATE);
                }}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              >
                {DELTA_LAUNCH_CITIES.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
                <option value="Other">Other City</option>
              </select>
            </div>
            <div>
              <label htmlFor="onb-state" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                State
              </label>
              <input
                id="onb-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="onb-country" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Country
              </label>
              <input
                id="onb-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          {selectedCityOption === 'Other' && (
            <div>
              <label htmlFor="onb-custom-city" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Specify City *
              </label>
              <input
                id="onb-custom-city"
                type="text"
                required
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div>
            <label htmlFor="onb-org" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Organisation / Business Name (optional)
            </label>
            <input
              id="onb-org"
              type="text"
              value={organisationName}
              onChange={(e) => setOrganisationName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 px-5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Provisioning Studio Workspace…' : 'Activate Studio Workspace'}
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2.5 text-sm font-medium border border-[#262626] rounded-xl text-[#A3A3A3] hover:text-[#FFFFFF] hover:bg-[#1F1F1F] transition-colors"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { supabaseConfigured, requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-16">
      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#FF4D00]">
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>Password Recovery</span>
          </div>
          <h1 className="font-display text-3xl font-bold">Reset Your Password</h1>
          <p className="text-sm text-[#A3A3A3]">
            Enter the email address linked to your THRiLLZ / Creative Studio account and we will
            send a secure recovery link.
          </p>
        </div>

        {!supabaseConfigured && <SupabaseUnconfiguredNotice />}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        {sent ? (
          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 space-y-2">
            <p className="font-semibold">Recovery email dispatched</p>
            <p className="text-xs leading-relaxed">
              If an account exists for <span className="font-mono text-[#FFFFFF]">{email}</span>,
              you will receive a password reset link shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !supabaseConfigured}
              className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
            >
              {loading ? 'Sending Reset Link…' : 'Send Recovery Link'}
            </button>
          </form>
        )}

        <p className="text-xs text-[#A3A3A3] pt-2 border-t border-[#262626]">
          Remembered your password?{' '}
          <Link to="/auth/login" className="text-[#FF4D00] hover:underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const { supabaseConfigured, recoveryMode, updatePassword, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function inspectRecoverySession() {
      if (!supabase) {
        if (active) setChecking(false);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      if (code) {
        const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeErr && active) {
          setError(exchangeErr.message);
        }
      }
      const { data } = await supabase.auth.getSession();
      if (active) {
        setReady(Boolean(data.session) || recoveryMode);
        setChecking(false);
      }
    }
    void inspectRecoverySession();
    return () => {
      active = false;
    };
  }, [recoveryMode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      await refreshUser();
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-16">
      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Supabase Password Recovery</p>
          <h1 className="font-display text-3xl font-bold">Set a New Password</h1>
          <p className="text-sm text-[#A3A3A3]">
            Choose a strong new password for your shared THRiLLZ / Creative Studio account.
          </p>
        </div>

        {!supabaseConfigured && <SupabaseUnconfiguredNotice />}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        {done ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300">
              Your password has been updated successfully.
            </div>
            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
            >
              Continue to Workspace
            </button>
          </div>
        ) : checking ? (
          <div className="text-xs font-mono text-[#A3A3A3]">Validating recovery session…</div>
        ) : !ready ? (
          <div className="space-y-4 text-sm text-[#A3A3A3]">
            <p>
              No active password recovery session was detected. Recovery links expire after one use
              or a short window.
            </p>
            <Link
              to="/auth/forgot-password"
              className="inline-block px-4 py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
            >
              Request a New Recovery Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-pass" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                New Password (minimum 8 characters)
              </label>
              <input
                id="reset-pass"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>

            <div>
              <label htmlFor="reset-pass-confirm" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="reset-pass-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Updating Password…' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AuthCallbackPage() {
  const { user, onboardingRequired, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function processCallback() {
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const errDesc = search.get('error_description') || hash.get('error_description');
      if (errDesc) {
        if (active) setError(errDesc);
        return;
      }
      if (supabase) {
        const code = search.get('code');
        if (code) {
          const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exErr && active) {
            setError(exErr.message);
            return;
          }
        }
      }
      const type = search.get('type') || hash.get('type');
      if (type === 'recovery') {
        navigate('/auth/reset-password', { replace: true });
        return;
      }
      await refreshUser();
    }
    void processCallback();
    return () => {
      active = false;
    };
  }, [navigate, refreshUser]);

  useEffect(() => {
    if (user) {
      navigate(canAccessAdminConsole(user.roles) ? '/admin' : '/dashboard', { replace: true });
    } else if (onboardingRequired) {
      navigate('/auth/onboarding', { replace: true });
    }
  }, [user, onboardingRequired, navigate]);

  return (
    <div className="max-w-lg mx-auto px-6 py-20">
      <div className="bg-[#121212] border border-[#262626] rounded-xl p-8 text-center space-y-4">
        <h1 className="font-display text-xl font-semibold">Completing Authentication</h1>
        {error ? (
          <div className="space-y-4">
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
            <Link
              to="/auth/login"
              className="inline-block px-4 py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-[#FFB703]">
              {BRAND_CONFIG.studioSlogan}
            </div>
            <p className="text-xs font-mono text-[#A3A3A3]">
              Verifying your THRiLLZ Supabase session…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
