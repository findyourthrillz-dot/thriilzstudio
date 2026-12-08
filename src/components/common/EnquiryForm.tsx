import React, { useMemo, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DELTA_LAUNCH_CITIES, THRILLZ_ECOSYSTEM_CONFIG } from '../../config/ecosystem';
import { DEFAULT_LAUNCH_CITY, DEFAULT_LAUNCH_STATE, evaluateDivisionCityAvailability } from '../../shared/domain';
import type { CurrencyCode, DivisionSlug } from '../../shared/types';

interface EnquiryFormProps {
  defaultDivision?: DivisionSlug;
  compact?: boolean;
  initialCity?: string;
  initialBrief?: string;
}

const LAUNCH_CITY_NAMES = DELTA_LAUNCH_CITIES.map((c) => c.city);

export function EnquiryForm({
  defaultDivision = 'production',
  compact = false,
  initialCity: initialCityProp,
  initialBrief = '',
}: EnquiryFormProps) {
  const { user } = useAuth();
  const initialCity = initialCityProp || user?.city || DEFAULT_LAUNCH_CITY;
  const isPresetLaunchCity = LAUNCH_CITY_NAMES.includes(initialCity);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [organisationName, setOrganisationName] = useState(user?.organisationName || '');
  const [isThrillzBusiness, setIsThrillzBusiness] = useState(false);
  const [thrillzBusinessName, setThrillzBusinessName] = useState('');
  const [divisionSlug, setDivisionSlug] = useState<DivisionSlug>(defaultDivision);
  const [serviceInterest, setServiceInterest] = useState('Commercial production');
  const [selectedCityOption, setSelectedCityOption] = useState(
    isPresetLaunchCity ? initialCity : 'Other'
  );
  const [customCity, setCustomCity] = useState(isPresetLaunchCity ? '' : initialCity);
  const [country] = useState(user?.country || 'Nigeria');
  const [currency, setCurrency] = useState<CurrencyCode>('NGN');
  const [budgetRange, setBudgetRange] = useState('NGN 5M – 15M');
  const [targetDate, setTargetDate] = useState('');
  const [briefSummary, setBriefSummary] = useState(initialBrief);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const effectiveCity =
    selectedCityOption === 'Other' ? customCity.trim() || DEFAULT_LAUNCH_CITY : selectedCityOption;

  const coverageInfo = useMemo(() => {
    const defaultRules = THRILLZ_ECOSYSTEM_CONFIG.defaultDivisionCityCoverage.map((r) => ({
      id: `${r.divisionSlug}-${r.city}`,
      ...r,
    }));
    return evaluateDivisionCityAvailability(divisionSlug, effectiveCity, defaultRules);
  }, [divisionSlug, effectiveCity]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitEnquiry({
        fullName,
        email,
        phone,
        organisationName,
        isThrillzBusiness,
        thrillzBusinessName: isThrillzBusiness ? thrillzBusinessName || organisationName : undefined,
        divisionSlug,
        serviceInterest,
        city: effectiveCity,
        state: selectedCityOption === 'Other' ? 'Custom / Expansion' : DEFAULT_LAUNCH_STATE,
        country,
        currency,
        budgetRange,
        targetDate,
        briefSummary,
      });
      setSubmittedRef(res.enquiry.reference);
      setBriefSummary('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="bg-[#121212] border border-emerald-500/30 rounded-xl p-8">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-mono text-emerald-400 mb-1">
              Enquiry Logged · {submittedRef} · {effectiveCity}
            </p>
            <h3 className="text-xl font-semibold text-[#FFFFFF] mb-2">
              Project Brief Received by THRiLLZ Creative Studio
            </h3>
            <p className="text-sm text-[#A3A3A3] leading-relaxed mb-6">
              Our Delta State production desk has logged your brief under reference{' '}
              <span className="font-mono text-[#FFFFFF]">{submittedRef}</span> for{' '}
              <span className="text-[#FFFFFF]">{effectiveCity}</span>. A division producer will
              review scope, scheduling, and quotation parameters.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRef('')}
              className="px-4 py-2 text-sm font-medium bg-[#1F1F1F] border border-[#262626] text-[#FFFFFF] rounded-xl hover:border-[#FF4D00]/50 transition-colors"
            >
              Submit Another Enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enq-name" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Full Name *
          </label>
          <input
            id="enq-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ufuoma Onome"
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/50 focus:outline-none focus:border-[#FF4D00]"
          />
        </div>
        <div>
          <label htmlFor="enq-email" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Email Address *
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/50 focus:outline-none focus:border-[#FF4D00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enq-phone" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Phone (Nigeria or International) *
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 803 123 4567 or 08031234567"
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/50 focus:outline-none focus:border-[#FF4D00]"
          />
        </div>
        <div>
          <label htmlFor="enq-org" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Organisation / Brand
          </label>
          <input
            id="enq-org"
            type="text"
            value={organisationName}
            onChange={(e) => setOrganisationName(e.target.value)}
            placeholder="Brand, Venue or Agency Name"
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/50 focus:outline-none focus:border-[#FF4D00]"
          />
        </div>
      </div>

      {/* Operating City & Division */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="enq-division" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Studio Division *
          </label>
          <select
            id="enq-division"
            value={divisionSlug}
            onChange={(e) => setDivisionSlug(e.target.value as DivisionSlug)}
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
          >
            <option value="production">01. Production & Entertainment</option>
            <option value="creative-strategy">02. Creative Media & Strategy</option>
            <option value="talent">03. Talent Representation</option>
            <option value="equipment">04. Equipment & Resources</option>
            <option value="experiences">05. Experiences & Activations</option>
          </select>
        </div>

        <div>
          <label htmlFor="enq-city-select" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Operating City *
          </label>
          <select
            id="enq-city-select"
            value={selectedCityOption}
            onChange={(e) => setSelectedCityOption(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
          >
            {DELTA_LAUNCH_CITIES.map((loc) => (
              <option key={loc.city} value={loc.city}>
                {loc.city} ({loc.tierLabel})
              </option>
            ))}
            <option value="Other">Other City (Custom Location)</option>
          </select>
        </div>

        <div>
          <label htmlFor="enq-currency" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Currency & Budget
          </label>
          <div className="grid grid-cols-3 gap-2">
            <select
              id="enq-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="px-2.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
            </select>
            <input
              id="enq-budget"
              type="text"
              aria-label="Estimated Budget"
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              placeholder="5M – 15M"
              className="col-span-2 px-3 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>
        </div>
      </div>

      {selectedCityOption === 'Other' && (
        <div>
          <label htmlFor="enq-custom-city" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
            Specify City / State *
          </label>
          <input
            id="enq-custom-city"
            type="text"
            required
            value={customCity}
            onChange={(e) => setCustomCity(e.target.value)}
            placeholder="e.g. Sapele, Benin City, Abuja, Lagos..."
            className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
          />
        </div>
      )}

      {/* Configurable Service Coverage Notice */}
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-xs text-[#A3A3A3]">
        <Info className="w-4 h-4 text-[#FF4D00] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <span className="font-mono text-[#FFFFFF]">{effectiveCity} Coverage:</span>{' '}
          {coverageInfo.reason}
        </div>
      </div>

      {/* Existing THRiLLZ Business Integration Option */}
      <div className="p-3.5 rounded-lg bg-[#0A0A0A] border border-[#262626] space-y-2.5">
        <label className="flex items-center gap-2.5 text-xs text-[#FFFFFF] cursor-pointer">
          <input
            type="checkbox"
            checked={isThrillzBusiness}
            onChange={(e) => setIsThrillzBusiness(e.target.checked)}
            className="rounded border-[#262626] bg-[#0A0A0A] accent-[#FF4D00]"
          />
          <span>
            Listed on <span className="font-mono text-[#F59E0B]">thrillz.org</span>? Request commercial
            production or campaign support for a THRiLLZ UNIVERSE business.
          </span>
        </label>
        {isThrillzBusiness && (
          <input
            type="text"
            value={thrillzBusinessName}
            onChange={(e) => setThrillzBusinessName(e.target.value)}
            placeholder="Registered THRiLLZ Business / Venue Name"
            className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
          />
        )}
      </div>

      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="enq-service" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Specific Service
            </label>
            <input
              id="enq-service"
              type="text"
              value={serviceInterest}
              onChange={(e) => setServiceInterest(e.target.value)}
              placeholder="Commercial production, photography, event coverage..."
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>
          <div>
            <label htmlFor="enq-date" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
              Target Shoot / Launch Date
            </label>
            <input
              id="enq-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] focus:outline-none focus:border-[#FF4D00]"
            />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="enq-brief" className="block text-xs font-medium text-[#A3A3A3] mb-1.5">
          Project Brief & Deliverables *
        </label>
        <textarea
          id="enq-brief"
          rows={4}
          required
          minLength={15}
          value={briefSummary}
          onChange={(e) => setBriefSummary(e.target.value)}
          placeholder="Outline your concept, deliverables, Delta State shoot locations, or talent/equipment requirements..."
          className="w-full px-3.5 py-2.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm text-[#FFFFFF] placeholder:text-[#A3A3A3]/50 focus:outline-none focus:border-[#FF4D00]"
        />
      </div>

      <div className="flex items-center justify-between gap-4 pt-1">
        <p className="text-xs text-[#A3A3A3]">
          Default Operating Region: Delta State, {country} · Routed to Studio Operations.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 text-sm font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {submitting ? 'Submitting Brief…' : 'Submit Project Enquiry'}
        </button>
      </div>
    </form>
  );
}
