import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_LAUNCH_CITY, DEFAULT_LAUNCH_STATE, canAccessAdminConsole } from '../../shared/domain';
import type { UserRole } from '../../shared/types';

const DEMO_ACCOUNTS = [
  { label: 'Studio Super Admin', email: 'admin@studio.thrillz.org' },
  { label: 'Project Manager', email: 'pm@studio.thrillz.org' },
  { label: 'Client (Delta Crest)', email: 'client@verveafrica.example' },
  { label: 'Represented Talent', email: 'zainab.talent@example.com' },
  { label: 'Registered Talent', email: 'emeka.talent@example.com' },
  { label: 'Production Crew', email: 'crew@studio.thrillz.org' },
  { label: 'Equipment Vendor', email: 'vendor@cinerentng.example' },
];

const LAUNCH_CITY_NAMES = DELTA_LAUNCH_CITIES.map((c) => c.city);

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (from && (!canAccessAdminConsole(user.roles) || from.startsWith('/admin'))) {
        navigate(from, { replace: true });
      } else if (canAccessAdminConsole(user.roles)) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword('ThrillzStudio2026!');
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-6 bg-[#121212] border border-white/10 rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Operations Portal</p>
          <h1 className="font-display text-3xl font-bold">Sign In to THRiLLZ Studio</h1>
          <p className="text-sm text-[#A1A1AA]">
            Access client projects, talent opportunities, crew call sheets, equipment rentals, or
            Delta State studio administration.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label htmlFor="login-pass" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Password
            </label>
            <input
              id="login-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-[#A1A1AA] pt-2 border-t border-white/10">
          Need an account?{' '}
          <Link to="/auth/register" className="text-[#FF4D00] hover:underline">
            Register as Client, Talent, Crew or Partner
          </Link>
        </p>
      </div>

      <div className="lg:col-span-6 bg-[#121212] border border-white/10 rounded-xl p-8 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[#FF4D00]">Sandbox Verification Accounts</div>
          <h2 className="font-display text-xl font-semibold">Test Role-Based Access Control</h2>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Select any seeded account below to populate credentials and test server-enforced RBAC
            permissions across roles.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc.email)}
              className="text-left p-3 rounded-lg bg-[#0A0A0A] border border-white/10 hover:border-[#FF4D00]/70 transition-colors"
            >
              <div className="text-xs font-semibold text-[#FFFFFF]">{acc.label}</div>
              <div className="text-[11px] font-mono text-[#A1A1AA] truncate mt-0.5">{acc.email}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCityOption, setSelectedCityOption] = useState(DEFAULT_LAUNCH_CITY);
  const [customCity, setCustomCity] = useState('');
  const [stateName, setStateName] = useState(DEFAULT_LAUNCH_STATE);
  const [country, setCountry] = useState('Nigeria');
  const [organisationName, setOrganisationName] = useState('');
  const [thrillzUserId, setThrillzUserId] = useState('');
  const [accountType, setAccountType] = useState<UserRole>('client');
  const [talentCategory, setTalentCategory] = useState('Actor / Performer');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    setLoading(true);
    try {
      await register({
        fullName,
        email,
        phone,
        city: effectiveCity,
        state: stateName,
        country,
        organisationName,
        thrillzUserId: thrillzUserId.trim() || undefined,
        accountType,
        talentCategory,
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <div className="bg-[#121212] border border-white/10 rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#FF4D00]">Delta State Studio Onboarding</p>
          <h1 className="font-display text-3xl font-bold">Create THRiLLZ Studio Account</h1>
          <p className="text-sm text-[#A1A1AA]">
            Register as a client, creative talent, production crew member, or equipment partner
            across Asaba, Warri, Abraka, and Ughelli. Official representation and admin roles
            require internal approval.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-role" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Account Type *
            </label>
            <select
              id="reg-role"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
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
              <label htmlFor="reg-cat" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Primary Creative Discipline
              </label>
              <input
                id="reg-cat"
                type="text"
                value={talentCategory}
                onChange={(e) => setTalentCategory(e.target.value)}
                placeholder="Actor, Musician, Director, Model, Photographer..."
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Phone (NG / Intl) *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 803 123 4567"
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-org" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Organisation / Studio Name
              </label>
              <input
                id="reg-org"
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="reg-city" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Launch City *
              </label>
              <select
                id="reg-city"
                value={selectedCityOption}
                onChange={(e) => handleCitySelect(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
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
              <label htmlFor="reg-state" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                State / Region
              </label>
              <input
                id="reg-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
            <div>
              <label htmlFor="reg-country" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Country
              </label>
              <input
                id="reg-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          </div>

          {selectedCityOption === 'Other' && (
            <div>
              <label htmlFor="reg-custom-city" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Specify City *
              </label>
              <input
                id="reg-custom-city"
                type="text"
                required
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                placeholder="e.g. Sapele, Benin City, Abuja, Lagos..."
                className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
              />
            </div>
          )}

          <div>
            <label htmlFor="reg-thrillz-id" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              THRiLLZ Ecosystem Account ID / Handle <span className="text-[#F59E0B]">(optional)</span>
            </label>
            <input
              id="reg-thrillz-id"
              type="text"
              value={thrillzUserId}
              onChange={(e) => setThrillzUserId(e.target.value)}
              placeholder="Existing thrillz.org user or business reference"
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
              Password (minimum 8 characters) *
            </label>
            <input
              id="reg-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-white/15 rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-lg hover:bg-[#FF6624] disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#A1A1AA] pt-2 border-t border-white/10">
          Already registered?{' '}
          <Link to="/auth/login" className="text-[#FF4D00] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
