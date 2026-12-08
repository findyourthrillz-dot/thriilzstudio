import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Plus } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { api, type DashboardSummaryResponse } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_LAUNCH_CITY, formatCurrency, getRoleDisplayLabel } from '../../shared/domain';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';

const LAUNCH_CITY_NAMES = DELTA_LAUNCH_CITIES.map((c) => c.city);

export function DashboardWorkspace() {
  const { user, refreshUser } = useAuth();
  const location = useLocation();
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Profile / Talent edit state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [cityOption, setCityOption] = useState(DEFAULT_LAUNCH_CITY);
  const [customCity, setCustomCity] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState('available');

  // Vendor equipment submission state
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState('Cameras');
  const [eqRate, setEqRate] = useState('180000');
  const [eqDeposit, setEqDeposit] = useState('250000');
  const [eqCityOption, setEqCityOption] = useState(DEFAULT_LAUNCH_CITY);
  const [eqCustomCity, setEqCustomCity] = useState('');
  const [eqDesc, setEqDesc] = useState('');

  const loadData = useCallback(async () => {
    try {
      const res = await api.getDashboardSummary();
      setData(res);
      setFullName(res.user.fullName);
      setPhone(res.user.phone);
      const userCity = res.user.city || DEFAULT_LAUNCH_CITY;
      if (LAUNCH_CITY_NAMES.includes(userCity)) {
        setCityOption(userCity);
        setCustomCity('');
      } else {
        setCityOption('Other');
        setCustomCity(userCity);
      }
      if (res.talentProfile) {
        setBio(res.talentProfile.bio);
        setSkillsText(res.talentProfile.skills.join(', '));
        setAvailabilityStatus(res.talentProfile.availabilityStatus);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function handleNotificationRead(id: string) {
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
          }
        : prev
    );
  }

  async function handleApproveDeliverable(projectId: string, deliverableId: string) {
    setToast('');
    setError('');
    try {
      await api.approveDeliverable(projectId, deliverableId);
      setToast('Deliverable approved and logged to project history.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed.');
    }
  }

  async function handleApplyOpportunity(oppId: string) {
    setToast('');
    setError('');
    try {
      await api.applyToOpportunity(oppId, 'Applied from THRiLLZ Workspace.');
      setToast('Application submitted successfully.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Application failed.');
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setToast('');
    setError('');
    const resolvedCity =
      cityOption === 'Other' ? customCity.trim() || DEFAULT_LAUNCH_CITY : cityOption;
    try {
      await api.updateProfile({
        fullName,
        phone,
        city: resolvedCity,
        bio,
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        availabilityStatus,
      });
      await refreshUser();
      await loadData();
      setToast('Profile changes saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    }
  }

  async function handleSubmitEquipment(e: React.FormEvent) {
    e.preventDefault();
    setToast('');
    setError('');
    const resolvedEqCity =
      eqCityOption === 'Other' ? eqCustomCity.trim() || DEFAULT_LAUNCH_CITY : eqCityOption;
    try {
      await api.submitVendorEquipment({
        name: eqName,
        category: eqCategory,
        dailyRateNgn: Number(eqRate),
        securityDepositNgn: Number(eqDeposit),
        locationCity: resolvedEqCity,
        description: eqDesc,
      });
      setEqName('');
      setEqDesc('');
      setToast('Equipment submitted for Studio Admin approval.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit equipment.');
    }
  }

  const section = location.pathname.replace('/dashboard', '').replace('/', '') || 'overview';

  const titles: Record<string, string> = {
    overview: 'Operations Workspace',
    client: 'Client Portal',
    talent: 'Talent Workspace',
    crew: 'Production Crew Schedule',
    equipment: 'Equipment Vendor Hub',
    projects: 'Assigned Projects',
    bookings: 'Bookings & Rentals',
    opportunities: 'Casting & Crew Opportunities',
    messages: 'Studio Communications',
    documents: 'Documents & Deliverables',
    settings: 'Account Settings',
  };

  return (
    <WorkspaceLayout
      title={titles[section] || 'Operations Workspace'}
      breadcrumb={`Dashboard / ${titles[section] || 'Overview'}`}
      notifications={data?.notifications}
      onNotificationRead={handleNotificationRead}
    >
      {error && (
        <div role="alert" className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300">
          {error}
        </div>
      )}
      {toast && (
        <div className="mb-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Role Banner */}
          <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-[#FF4D00]">
                Active Role: {user?.roles.map(getRoleDisplayLabel).join(' · ')}
              </div>
              <h2 className="font-display text-2xl font-bold mt-1">Welcome, {data.user.fullName}</h2>
              <p className="text-xs text-[#A3A3A3] mt-1">
                {data.user.city}, {data.user.state || 'Delta State'}, {data.user.country}
                {data.user.organisationName ? ` · ${data.user.organisationName}` : ''}
                {data.user.thrillzUserId ? ` · THRiLLZ ID: ${data.user.thrillzUserId}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="px-4 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors whitespace-nowrap"
              >
                Submit New Enquiry
              </Link>
              <Link
                to="/equipment"
                className="px-4 py-2 text-xs font-medium border border-[#262626] rounded-xl hover:bg-[#1F1F1F] transition-colors whitespace-nowrap"
              >
                Browse Equipment
              </Link>
              <a
                href={BRAND_CONFIG.parentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border border-[#F59E0B]/30 text-[#F59E0B] rounded-xl hover:bg-[#F59E0B]/10 transition-colors whitespace-nowrap"
              >
                THRiLLZ.org
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* KPI Strip */}
          {(section === 'overview' || section === 'client') && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                <div className="text-xs text-[#A3A3A3]">Assigned Projects</div>
                <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                  {data.projects.length}
                </div>
              </div>
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                <div className="text-xs text-[#A3A3A3]">Active Enquiries</div>
                <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                  {data.enquiries.length}
                </div>
              </div>
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                <div className="text-xs text-[#A3A3A3]">Rental Requests</div>
                <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                  {data.rentals.length}
                </div>
              </div>
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                <div className="text-xs text-[#A3A3A3]">Unread Alerts</div>
                <div className="font-mono text-2xl font-semibold mt-2 tabular-nums text-[#FF4D00]">
                  {data.notifications.filter((n) => !n.read).length}
                </div>
              </div>
            </div>
          )}

          {/* Projects & Deliverable Approval */}
          {(section === 'overview' ||
            section === 'client' ||
            section === 'projects' ||
            section === 'crew' ||
            section === 'documents') && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-5">
              <h3 className="font-display text-lg font-semibold">Production Projects &amp; Deliverables</h3>
              {data.projects.length === 0 ? (
                <p className="text-sm text-[#A3A3A3]">
                  No active projects assigned to your account yet.
                </p>
              ) : (
                <div className="divide-y divide-[#262626]">
                  {data.projects.map((p) => (
                    <div
                      key={p.id}
                      className="py-5 first:pt-0 last:pb-0 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono text-[#FF4D00]">
                            {p.reference} · {p.category} · {p.city}, {p.state || 'Delta State'}
                          </div>
                          <div className="text-base font-semibold text-[#FFFFFF] mt-0.5">
                            {p.title}
                          </div>
                        </div>
                        <div className="text-xs font-mono text-[#D4D4D4] capitalize tabular-nums">
                          Status: {p.status.replace('_', ' ')}
                          {p.budgetMinor > 0 && ` · ${formatCurrency(p.budgetMinor, p.currency)}`}
                        </div>
                      </div>

                      <div className="border-t border-[#1F1F1F] pt-3 space-y-2">
                        <div className="text-xs font-mono text-[#A3A3A3]">Deliverables</div>
                        {p.deliverables.map((d) => (
                          <div
                            key={d.id}
                            className="flex flex-wrap items-center justify-between gap-3 text-sm py-1.5"
                          >
                            <span>{d.title}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono capitalize text-[#A3A3A3]">
                                {d.status.replace('_', ' ')}
                              </span>
                              {d.status === 'in_review' && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveDeliverable(p.id, d.id)}
                                  className="px-3.5 py-1.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                                >
                                  Approve Deliverable
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Talent Workspace */}
          {(section === 'talent' || section === 'settings') && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {data.talentProfile ? 'Talent Profile & Verification Status' : 'Profile Settings'}
                  </h3>
                  {data.talentProfile && (
                    <p className="text-xs font-mono text-[#FF4D00] mt-1 capitalize">
                      Tier: {data.talentProfile.representationStatus} · Verified:{' '}
                      {data.talentProfile.verified ? 'Yes (Publicly Listed)' : 'Pending Screening'}
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="prof-name" className="block text-xs text-[#A3A3A3] mb-1">
                      Display / Full Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="block text-xs text-[#A3A3A3] mb-1">
                      Phone
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-city" className="block text-xs text-[#A3A3A3] mb-1">
                      Launch City (Delta State)
                    </label>
                    <select
                      id="prof-city"
                      value={cityOption}
                      onChange={(e) => setCityOption(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                    >
                      {DELTA_LAUNCH_CITIES.map((c) => (
                        <option key={c.city} value={c.city}>
                          {c.city} ({c.tierLabel})
                        </option>
                      ))}
                      <option value="Other">Other City</option>
                    </select>
                  </div>
                </div>

                {cityOption === 'Other' && (
                  <div>
                    <label htmlFor="prof-custom-city" className="block text-xs text-[#A3A3A3] mb-1">
                      Custom City
                    </label>
                    <input
                      id="prof-custom-city"
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                    />
                  </div>
                )}

                {data.talentProfile && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="prof-avail" className="block text-xs text-[#A3A3A3] mb-1">
                          Availability Status
                        </label>
                        <select
                          id="prof-avail"
                          value={availabilityStatus}
                          onChange={(e) => setAvailabilityStatus(e.target.value)}
                          className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                        >
                          <option value="available">Available</option>
                          <option value="booked">Booked</option>
                          <option value="on_location">On Location</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="prof-skills" className="block text-xs text-[#A3A3A3] mb-1">
                          Skills (comma-separated)
                        </label>
                        <input
                          id="prof-skills"
                          type="text"
                          value={skillsText}
                          onChange={(e) => setSkillsText(e.target.value)}
                          className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="prof-bio" className="block text-xs text-[#A3A3A3] mb-1">
                        Biography
                      </label>
                      <textarea
                        id="prof-bio"
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm focus:outline-none focus:border-[#FF4D00]"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                >
                  Save Profile
                </button>
              </form>
            </div>
          )}

          {/* Opportunities Board */}
          {(section === 'overview' || section === 'talent' || section === 'opportunities') && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
              <h3 className="font-display text-lg font-semibold">Open Production Opportunities</h3>
              <div className="divide-y divide-[#262626]">
                {data.opportunities.map((opp) => {
                  const applied = data.applications.some((a) => a.opportunityId === opp.id);
                  return (
                    <div
                      key={opp.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-xs font-mono text-[#FF4D00]">
                          {opp.reference} · {opp.location} · {opp.shootDates}
                        </div>
                        <div className="text-sm font-semibold text-[#FFFFFF] mt-0.5">{opp.title}</div>
                        <div className="text-xs text-[#A3A3A3] mt-0.5">{opp.compensationLabel}</div>
                      </div>
                      {applied ? (
                        <span className="text-xs font-mono text-emerald-400">Applied</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleApplyOpportunity(opp.id)}
                          className="px-4 py-2 text-xs font-semibold bg-[#1F1F1F] border border-[#262626] text-[#FFFFFF] rounded-xl hover:border-[#FF4D00]/50 transition-colors whitespace-nowrap self-start"
                        >
                          Apply Now
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vendor Equipment Hub */}
          {section === 'equipment' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#FF4D00]" aria-hidden="true" />
                  Submit Partner Equipment
                </h3>
                <form onSubmit={handleSubmitEquipment} className="space-y-3">
                  <div>
                    <label htmlFor="veq-name" className="block text-xs text-[#A3A3A3] mb-1">
                      Equipment Name *
                    </label>
                    <input
                      id="veq-name"
                      type="text"
                      required
                      value={eqName}
                      onChange={(e) => setEqName(e.target.value)}
                      placeholder="Sony FX6 Cinema Kit"
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="veq-cat" className="block text-xs text-[#A3A3A3] mb-1">
                        Category
                      </label>
                      <select
                        id="veq-cat"
                        value={eqCategory}
                        onChange={(e) => setEqCategory(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      >
                        <option value="Cameras">Cameras</option>
                        <option value="Lenses">Lenses</option>
                        <option value="Lighting">Lighting</option>
                        <option value="Audio Equipment">Audio Equipment</option>
                        <option value="Video Equipment">Video Equipment</option>
                        <option value="Grip Equipment">Grip Equipment</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="veq-city" className="block text-xs text-[#A3A3A3] mb-1">
                        Staging City
                      </label>
                      <select
                        id="veq-city"
                        value={eqCityOption}
                        onChange={(e) => setEqCityOption(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      >
                        {DELTA_LAUNCH_CITIES.map((c) => (
                          <option key={c.city} value={c.city}>
                            {c.city}
                          </option>
                        ))}
                        <option value="Other">Other City</option>
                      </select>
                    </div>
                  </div>
                  {eqCityOption === 'Other' && (
                    <div>
                      <label htmlFor="veq-custom-city" className="block text-xs text-[#A3A3A3] mb-1">
                        Specify Staging City *
                      </label>
                      <input
                        id="veq-custom-city"
                        type="text"
                        required
                        value={eqCustomCity}
                        onChange={(e) => setEqCustomCity(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="veq-rate" className="block text-xs text-[#A3A3A3] mb-1">
                        Daily Rate (NGN)
                      </label>
                      <input
                        id="veq-rate"
                        type="number"
                        value={eqRate}
                        onChange={(e) => setEqRate(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="veq-dep" className="block text-xs text-[#A3A3A3] mb-1">
                        Deposit (NGN)
                      </label>
                      <input
                        id="veq-dep"
                        type="number"
                        value={eqDeposit}
                        onChange={(e) => setEqDeposit(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="veq-desc" className="block text-xs text-[#A3A3A3] mb-1">
                      Description
                    </label>
                    <textarea
                      id="veq-desc"
                      rows={2}
                      value={eqDesc}
                      onChange={(e) => setEqDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                  >
                    Submit for Studio Approval
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold">My Listed Inventory</h3>
                {data.equipment.length === 0 ? (
                  <p className="text-sm text-[#A3A3A3]">No equipment registered under your account.</p>
                ) : (
                  <div className="divide-y divide-[#262626]">
                    {data.equipment.map((eq) => (
                      <div key={eq.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-sm font-medium text-[#FFFFFF]">{eq.name}</div>
                          <div className="text-xs text-[#A3A3A3]">
                            {eq.category} · {eq.locationCity} ·{' '}
                            {formatCurrency(eq.dailyRateMinor, eq.currency)}/day
                          </div>
                        </div>
                        <span className="text-xs font-mono capitalize text-[#FF4D00]">
                          {eq.approvalStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Enquiries & Rentals Tables */}
          {(section === 'overview' || section === 'client' || section === 'bookings' || section === 'messages') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold">Project Enquiries</h3>
                {data.enquiries.length === 0 ? (
                  <p className="text-sm text-[#A3A3A3]">No enquiries recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#262626]">
                    {data.enquiries.map((e) => (
                      <div key={e.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-[#FF4D00]">
                            {e.reference} · {e.city}
                          </span>
                          <span className="capitalize text-[#D4D4D4]">{e.leadStatus.replace('_', ' ')}</span>
                        </div>
                        <div className="text-sm font-medium text-[#FFFFFF]">
                          {e.serviceInterest}
                          {e.isThrillzBusiness && (
                            <span className="ml-2 text-xs font-mono text-[#F59E0B]">
                              · THRiLLZ Business
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#A3A3A3] line-clamp-1">{e.briefSummary}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold">Equipment Rental Requests</h3>
                {data.rentals.length === 0 ? (
                  <p className="text-sm text-[#A3A3A3]">No equipment rental requests recorded.</p>
                ) : (
                  <div className="divide-y divide-[#262626]">
                    {data.rentals.map((r) => (
                      <div key={r.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-[#FF4D00]">{r.reference}</span>
                          <span className="capitalize text-[#D4D4D4]">{r.status.replace('_', ' ')}</span>
                        </div>
                        <div className="text-sm font-medium text-[#FFFFFF]">{r.equipmentName}</div>
                        <div className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                          {r.startDate} to {r.endDate} ·{' '}
                          {formatCurrency(r.totalQuotedMinor, r.currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </WorkspaceLayout>
  );
}
