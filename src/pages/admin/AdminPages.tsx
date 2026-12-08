import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, MapPin } from 'lucide-react';
import { DELTA_LAUNCH_CITIES } from '../../config/ecosystem';
import { api, type AdminOverviewResponse } from '../../services/api';
import type { EcosystemBridgeStatus } from '../../../server/services/ecosystemBridge';
import { formatCurrency } from '../../shared/domain';
import type {
  AuditLogRecord,
  DivisionCityCoverage,
  EnquiryRecord,
  EquipmentItem,
  OpportunityRecord,
  PortfolioProject,
  ProjectRecord,
  PublicUser,
  RentalRequestRecord,
  ServiceLocationSetting,
  SystemIntegrationStatus,
  TalentPrivateRecord,
  UserRole,
} from '../../shared/types';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';

const ADMIN_CITY_FILTERS = [
  { label: 'All Cities', value: 'all' },
  ...DELTA_LAUNCH_CITIES.map((c) => ({ label: c.city, value: c.city })),
  { label: 'Other Cities', value: 'other' },
];

const DIVISION_LABELS: Record<string, string> = {
  production: '01 · Production',
  'creative-strategy': '02 · Creative Strategy',
  talent: '03 · Talent',
  equipment: '04 · Equipment',
  experiences: '05 · Experiences',
};

export function AdminConsole() {
  const location = useLocation();
  const section = location.pathname.replace('/admin', '').replace('/', '') || 'overview';

  const [cityFilter, setCityFilter] = useState('all');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [talents, setTalents] = useState<TalentPrivateRecord[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [rentals, setRentals] = useState<RentalRequestRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioProject[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [integrations, setIntegrations] = useState<SystemIntegrationStatus | null>(null);
  const [ecosystem, setEcosystem] = useState<EcosystemBridgeStatus | null>(null);
  const [locations, setLocations] = useState<ServiceLocationSetting[]>([]);
  const [serviceCoverage, setServiceCoverage] = useState<DivisionCityCoverage[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // CMS Portfolio creation form
  const [pfTitle, setPfTitle] = useState('');
  const [pfClient, setPfClient] = useState('');
  const [pfCategory, setPfCategory] = useState('Commercials');
  const [pfLocation, setPfLocation] = useState('Asaba, Delta State');
  const [pfSummary, setPfSummary] = useState('');

  // Opportunity creation form
  const [oppTitle, setOppTitle] = useState('');
  const [oppCategory, setOppCategory] = useState('Commercial Shoot');
  const [oppLocation, setOppLocation] = useState('Asaba, Delta State');
  const [oppDates, setOppDates] = useState('Jan 2027');
  const [oppComp, setOppComp] = useState('NGN 450,000');
  const [oppDesc, setOppDesc] = useState('');

  // Location creation form
  const [locCity, setLocCity] = useState('');
  const [locState, setLocState] = useState('Delta State');
  const [locCountry, setLocCountry] = useState('Nigeria');
  const [locRegion, setLocRegion] = useState('');
  const [locTier, setLocTier] = useState<'supported_expansion' | 'external_expansion'>('supported_expansion');

  const loadSection = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (section === 'overview' || section === 'reports') {
        const ov = await api.getAdminOverview();
        setOverview(ov);
      }
      if (section === 'clients') {
        const res = await api.getAdminEnquiries(cityFilter);
        setEnquiries(res.items);
      }
      if (section === 'talents') {
        const res = await api.getAdminTalents(cityFilter);
        setTalents(res.items);
      }
      if (section === 'equipment') {
        const res = await api.getAdminEquipment(cityFilter);
        setEquipment(res.items);
      }
      if (section === 'rentals' || section === 'bookings' || section === 'finance' || section === 'contracts') {
        const [rRes, pRes] = await Promise.all([
          api.getAdminRentals(cityFilter),
          api.getAdminProjects(cityFilter),
        ]);
        setRentals(rRes.items);
        setProjects(pRes.items);
      }
      if (section === 'projects' || section === 'production') {
        const res = await api.getAdminProjects(cityFilter);
        setProjects(res.items);
      }
      if (section === 'content') {
        const res = await api.getAdminPortfolio();
        setPortfolio(res.items);
      }
      if (section === 'opportunities') {
        const res = await api.getAdminOpportunities();
        setOpportunities(res.items);
      }
      if (section === 'users') {
        const res = await api.getAdminUsers();
        setUsers(res.items);
      }
      if (section === 'audit-logs') {
        const res = await api.getAuditLogs();
        setAuditLogs(res.items);
      }
      if (section === 'settings') {
        const res = await api.getAdminSettings();
        setIntegrations(res.integrations);
        setEcosystem(res.ecosystem);
        setLocations(res.serviceLocations);
        setServiceCoverage(res.serviceCoverage || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin view.');
    } finally {
      setLoading(false);
    }
  }, [section, cityFilter]);

  useEffect(() => {
    void loadSection();
  }, [loadSection]);

  async function runAction(fn: () => Promise<unknown>, successMessage: string) {
    setError('');
    setToast('');
    try {
      await fn();
      setToast(successMessage);
      await loadSection();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    }
  }

  async function handleCreatePortfolio(e: React.FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api.createPortfolioEntry({
        title: pfTitle,
        clientName: pfClient,
        category: pfCategory,
        location: pfLocation,
        summary: pfSummary,
        featured: true,
        published: true,
      });
      setPfTitle('');
      setPfClient('');
      setPfSummary('');
    }, 'Portfolio entry published to public showcase.');
  }

  async function handleCreateOpportunity(e: React.FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api.createOpportunity({
        title: oppTitle,
        category: oppCategory,
        location: oppLocation,
        shootDates: oppDates,
        compensationLabel: oppComp,
        description: oppDesc,
      });
      setOppTitle('');
      setOppDesc('');
    }, 'Opportunity published.');
  }

  async function handleAddLocation(e: React.FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await api.addServiceLocation({
        city: locCity,
        state: locState,
        country: locCountry,
        regionLabel: locRegion,
        tier: locTier,
      });
      setLocCity('');
      setLocRegion('');
    }, 'Service location added and default division coverage rules seeded.');
  }

  const showCityFilter =
    section === 'clients' ||
    section === 'talents' ||
    section === 'equipment' ||
    section === 'rentals' ||
    section === 'bookings' ||
    section === 'projects' ||
    section === 'production';

  const titleMap: Record<string, string> = {
    overview: 'Studio Administration',
    clients: 'Clients & Enquiry CRM',
    talents: 'Talent Screening & Representation',
    projects: 'Project Management',
    production: 'Production Workspace',
    equipment: 'Equipment Inventory & Approvals',
    rentals: 'Rental Operations',
    bookings: 'Bookings Overview',
    opportunities: 'Opportunities & Casting',
    content: 'Portfolio CMS',
    finance: 'Finance & Commercial Summary',
    contracts: 'Contracts & Agreements',
    reports: 'Operational Reports',
    users: 'Users & Role Administration',
    'audit-logs': 'Security & Audit Trail',
    settings: 'System Settings & THRiLLZ UNIVERSE',
  };

  return (
    <WorkspaceLayout
      title={titleMap[section] || 'Administration'}
      breadcrumb={`Admin / ${titleMap[section] || 'Overview'}`}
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

      {showCityFilter && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-[#121212] border border-[#262626] rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-mono text-[#A3A3A3]">
            <MapPin className="w-3.5 h-3.5 text-[#FF4D00]" aria-hidden="true" />
            <span>Filter by Delta State Launch City:</span>
          </div>
          <div
            className="inline-flex flex-wrap gap-1 bg-[#0A0A0A] border border-[#262626] p-1 rounded-xl"
            role="group"
            aria-label="Filter records by city"
          >
            {ADMIN_CITY_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setCityFilter(f.value)}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg transition-colors whitespace-nowrap ${
                  cityFilter === f.value
                    ? 'bg-[#FF4D00] text-[#0A0A0A] font-bold'
                    : 'text-[#A3A3A3] hover:text-[#FFFFFF]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-[#121212] border border-[#262626] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Overview / Reports */}
          {(section === 'overview' || section === 'reports') && overview && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                  <div className="text-xs text-[#A3A3A3]">Registered Clients</div>
                  <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                    {overview.kpis.totalClients}
                  </div>
                </div>
                <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                  <div className="text-xs text-[#A3A3A3]">Active Projects</div>
                  <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                    {overview.kpis.activeProjects}
                  </div>
                </div>
                <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                  <div className="text-xs text-[#A3A3A3]">New Enquiries</div>
                  <div className="font-mono text-2xl font-semibold mt-2 tabular-nums text-[#FF4D00]">
                    {overview.kpis.newEnquiries}
                  </div>
                </div>
                <div className="bg-[#121212] border border-[#262626] rounded-xl p-5">
                  <div className="text-xs text-[#A3A3A3]">Pending Verifications</div>
                  <div className="font-mono text-2xl font-semibold mt-2 tabular-nums">
                    {overview.kpis.pendingTalents + overview.kpis.pendingEquipment}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {overview.kpis.totalPipelineMinor !== null && (
                  <div className="lg:col-span-7 bg-[#121212] border border-[#262626] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-[#FF4D00]">
                        Confidential Commercial Pipeline (Finance / Admin Only)
                      </div>
                      <div className="font-mono text-3xl font-bold mt-1 tabular-nums">
                        {formatCurrency(overview.kpis.totalPipelineMinor, 'NGN')}
                      </div>
                    </div>
                    <div className="text-xs font-mono text-[#A3A3A3] space-y-1">
                      <div>Database Mode: {overview.integrations.databaseMode}</div>
                      <div>
                        Supabase Linked:{' '}
                        {overview.integrations.supabaseConfigured ? 'Connected' : 'Pending Env Config'}
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className={`${
                    overview.kpis.totalPipelineMinor !== null ? 'lg:col-span-5' : 'lg:col-span-12'
                  } bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-2`}
                >
                  <div className="text-xs font-mono text-[#F59E0B]">
                    THRiLLZ UNIVERSE &amp; Delta State Operations
                  </div>
                  <div className="text-sm font-semibold text-[#FFFFFF]">
                    Asaba (Primary) · Warri (Simultaneous) · Abraka &amp; Ughelli (Expansion)
                  </div>
                  <div className="text-xs text-[#A3A3A3]">
                    THRiLLZ Business Leads Logged:{' '}
                    <span className="font-mono text-[#FFFFFF] tabular-nums">
                      {overview.kpis.thrillzBusinessLeads ?? 0}
                    </span>{' '}
                    · Region: {overview.integrations.defaultState},{' '}
                    {overview.integrations.defaultCountry}
                  </div>
                </div>
              </div>

              <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Recent Operational Activity</h2>
                <div className="divide-y divide-[#262626]">
                  {overview.recentActivity.map((log) => (
                    <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-mono text-xs text-[#FF4D00] mr-2">{log.action}</span>
                        <span className="text-[#FFFFFF]">{log.summary}</span>
                      </div>
                      <span className="text-xs font-mono text-[#A3A3A3] shrink-0">
                        {log.actorEmail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* CRM Enquiries */}
          {section === 'clients' && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4 overflow-x-auto">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold">Inbound Client Enquiries</h2>
                <span className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                  {enquiries.length} record{enquiries.length === 1 ? '' : 's'}
                </span>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#1F1F1F]/50 border-b border-[#262626] text-xs font-mono text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-3">Reference</th>
                    <th className="py-3 px-3">Client / Organisation</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Division &amp; Brief</th>
                    <th className="py-3 px-3">Budget</th>
                    <th className="py-3 px-3">Lead Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {enquiries.map((e) => (
                    <tr key={e.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-3 font-mono text-xs text-[#FF4D00] whitespace-nowrap">
                        {e.reference}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-[#FFFFFF]">
                          {e.fullName}
                          {e.isThrillzBusiness && (
                            <span className="ml-2 text-xs font-mono text-[#F59E0B]">
                              · THRiLLZ Business
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#A3A3A3]">
                          {e.thrillzBusinessName || e.organisationName} · {e.email}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#A3A3A3] whitespace-nowrap">
                        {e.city}, {e.state || 'Delta State'}
                      </td>
                      <td className="py-3.5 pr-4 max-w-xs">
                        <div className="text-xs font-mono text-[#D4D4D4]">{e.divisionSlug}</div>
                        <div className="text-xs text-[#A3A3A3] line-clamp-2">{e.briefSummary}</div>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs whitespace-nowrap">
                        {e.budgetRange}
                      </td>
                      <td className="py-3.5">
                        <select
                          aria-label={`Lead status for ${e.reference}`}
                          value={e.leadStatus}
                          onChange={(ev) =>
                            runAction(
                              () => api.updateEnquiry(e.id, { leadStatus: ev.target.value }),
                              `Enquiry ${e.reference} updated to ${ev.target.value}.`
                            )
                          }
                          className="px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="qualified">Qualified</option>
                          <option value="proposal_sent">Proposal Sent</option>
                          <option value="negotiation">Negotiation</option>
                          <option value="won">Won</option>
                          <option value="lost">Lost</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Talent Screening */}
          {section === 'talents' && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">
                Talent Verification &amp; Representation Governance
              </h2>
              <p className="text-xs text-[#A3A3A3]">
                Newly registered accounts remain unverified until screened. Official representation
                can only be granted after verification.
              </p>
              <div className="divide-y divide-[#262626]">
                {talents.map((t) => (
                  <div
                    key={t.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-mono text-[#FF4D00] capitalize">
                        {t.representationStatus} · Verified: {t.verified ? 'Yes' : 'No'} · Agreement:{' '}
                        {t.agreementSigned ? 'Signed' : 'Unsigned'}
                      </div>
                      <div className="text-base font-semibold text-[#FFFFFF] mt-0.5">
                        {t.displayName} — {t.category}
                      </div>
                      <div className="text-xs text-[#A3A3A3] mt-0.5">
                        {t.email} · {t.phone} · {t.city}, {t.state || 'Delta State'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {t.representationStatus === 'registered' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () =>
                                api.updateTalentStatus(t.id, {
                                  representationStatus: 'verified',
                                  verified: true,
                                }),
                              `${t.displayName} verified and published to public directory.`
                            )
                          }
                          className="px-3.5 py-1.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                        >
                          Verify Talent
                        </button>
                      )}
                      {t.representationStatus === 'verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () =>
                                api.updateTalentStatus(t.id, {
                                  representationStatus: 'represented',
                                  featured: true,
                                }),
                              `${t.displayName} promoted to Represented Roster.`
                            )
                          }
                          className="px-3.5 py-1.5 text-xs font-bold bg-emerald-500 text-[#0A0A0A] rounded-xl hover:bg-emerald-400 transition-colors"
                        >
                          Approve Representation
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Equipment Approvals */}
          {section === 'equipment' && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Equipment Inventory &amp; Vendor Approvals</h2>
              <div className="divide-y divide-[#262626]">
                {equipment.map((eq) => (
                  <div
                    key={eq.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-mono text-[#FF4D00] capitalize">
                        {eq.approvalStatus} · {eq.ownerName}
                      </div>
                      <div className="text-sm font-semibold text-[#FFFFFF] mt-0.5">{eq.name}</div>
                      <div className="text-xs font-mono text-[#A3A3A3] tabular-nums">
                        {formatCurrency(eq.dailyRateMinor, eq.currency)}/day · {eq.locationCity}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {eq.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => api.updateEquipmentApproval(eq.id, 'approved'),
                              `${eq.name} approved for public rental catalogue.`
                            )
                          }
                          className="px-3.5 py-1.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                        >
                          Approve Listing
                        </button>
                      )}
                      {eq.approvalStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => api.updateEquipmentApproval(eq.id, 'rejected'),
                              `${eq.name} rejected.`
                            )
                          }
                          className="px-3.5 py-1.5 text-xs font-medium border border-red-500/40 text-red-300 rounded-xl hover:bg-red-500/10 transition-colors"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rentals & Finance */}
          {(section === 'rentals' ||
            section === 'bookings' ||
            section === 'finance' ||
            section === 'contracts') && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4 overflow-x-auto">
              <h2 className="font-display text-lg font-semibold">
                Rental Reservations &amp; Commercial Workflow
              </h2>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#1F1F1F]/50 border-b border-[#262626] text-xs font-mono text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-3">Reference</th>
                    <th className="py-3 px-3">Equipment</th>
                    <th className="py-3 px-3">Dates</th>
                    <th className="py-3 px-3">Quoted Total</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {rentals.map((r) => {
                    const nextMap: Record<string, string | null> = {
                      pending_approval: 'quotation',
                      quotation: 'awaiting_payment',
                      awaiting_payment: 'confirmed',
                      confirmed: 'checked_out',
                      checked_out: 'returned',
                      returned: 'completed',
                    };
                    const nextState = nextMap[r.status] || null;
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-3 font-mono text-xs text-[#FF4D00]">{r.reference}</td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium">{r.equipmentName}</div>
                          <div className="text-xs text-[#A3A3A3]">
                            {r.requesterName}
                            {r.locationCity ? ` · ${r.locationCity}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums">
                          {r.startDate} → {r.endDate}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums">
                          {formatCurrency(r.totalQuotedMinor, r.currency)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs capitalize">
                          {r.status.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-3">
                          {nextState ? (
                            <button
                              type="button"
                              onClick={() =>
                                runAction(
                                  () => api.updateRentalStatus(r.id, nextState),
                                  `${r.reference} moved to ${nextState.replace('_', ' ')}.`
                                )
                              }
                              className="px-3 py-1.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl whitespace-nowrap hover:bg-[#FF6624] transition-colors"
                            >
                              Advance to {nextState.replace('_', ' ')}
                            </button>
                          ) : (
                            <span className="text-xs text-[#A3A3A3]">Closed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Projects */}
          {(section === 'projects' || section === 'production') && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Studio Production Projects</h2>
              <div className="divide-y divide-[#262626]">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-mono text-[#FF4D00]">
                        {p.reference} · {p.clientName} · {p.city}, {p.state || 'Delta State'}
                      </div>
                      <div className="text-base font-semibold text-[#FFFFFF] mt-0.5">{p.title}</div>
                      <div className="text-xs font-mono text-[#A3A3A3] tabular-nums mt-0.5">
                        PM: {p.projectManagerName} · Budget: {formatCurrency(p.budgetMinor, p.currency)}
                      </div>
                    </div>
                    <select
                      aria-label={`Project status for ${p.reference}`}
                      value={p.status}
                      onChange={(e) =>
                        runAction(
                          () => api.updateProjectStatus(p.id, e.target.value),
                          `${p.reference} updated.`
                        )
                      }
                      className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                    >
                      <option value="enquiry">Enquiry</option>
                      <option value="briefing">Briefing</option>
                      <option value="proposal">Proposal</option>
                      <option value="approved">Approved</option>
                      <option value="pre_production">Pre-production</option>
                      <option value="production">Production</option>
                      <option value="post_production">Post-production</option>
                      <option value="client_review">Client Review</option>
                      <option value="completed">Completed</option>
                      <option value="on_hold">On Hold</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Portfolio CMS */}
          {section === 'content' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Publish Portfolio Entry</h2>
                <form onSubmit={handleCreatePortfolio} className="space-y-3">
                  <div>
                    <label htmlFor="cms-title" className="block text-xs text-[#A3A3A3] mb-1">
                      Project Title *
                    </label>
                    <input
                      id="cms-title"
                      type="text"
                      required
                      value={pfTitle}
                      onChange={(e) => setPfTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cms-client" className="block text-xs text-[#A3A3A3] mb-1">
                        Client
                      </label>
                      <input
                        id="cms-client"
                        type="text"
                        value={pfClient}
                        onChange={(e) => setPfClient(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-cat" className="block text-xs text-[#A3A3A3] mb-1">
                        Category
                      </label>
                      <select
                        id="cms-cat"
                        value={pfCategory}
                        onChange={(e) => setPfCategory(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      >
                        <option value="Commercials">Commercials</option>
                        <option value="Video Projects">Video Projects</option>
                        <option value="Campaigns">Campaigns</option>
                        <option value="Documentaries">Documentaries</option>
                        <option value="Brand Activations">Brand Activations</option>
                        <option value="Original Productions">Original Productions</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cms-loc" className="block text-xs text-[#A3A3A3] mb-1">
                      Location
                    </label>
                    <input
                      id="cms-loc"
                      type="text"
                      value={pfLocation}
                      onChange={(e) => setPfLocation(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="cms-sum" className="block text-xs text-[#A3A3A3] mb-1">
                      Editorial Summary *
                    </label>
                    <textarea
                      id="cms-sum"
                      rows={3}
                      required
                      value={pfSummary}
                      onChange={(e) => setPfSummary(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                  >
                    Publish Entry
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Managed Portfolio Entries</h2>
                <div className="divide-y divide-[#262626]">
                  {portfolio.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-medium">{p.title}</div>
                        <div className="text-xs text-[#A3A3A3]">
                          {p.category} · {p.clientName} · {p.location}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => api.updatePortfolioEntry(p.id, { featured: !p.featured }),
                              `Updated featured flag on "${p.title}".`
                            )
                          }
                          className={`px-3 py-1 text-xs rounded-lg border ${
                            p.featured
                              ? 'border-[#FF4D00] text-[#FF4D00]'
                              : 'border-[#262626] text-[#A3A3A3] hover:text-[#FFFFFF]'
                          }`}
                        >
                          {p.featured ? 'Featured' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () => api.updatePortfolioEntry(p.id, { published: !p.published }),
                              `Updated publish state on "${p.title}".`
                            )
                          }
                          className="px-3 py-1 text-xs rounded-lg bg-[#1F1F1F] border border-[#262626] text-[#FFFFFF] hover:border-[#FF4D00]/40"
                        >
                          {p.published ? 'Published' : 'Draft'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Opportunities Management */}
          {section === 'opportunities' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Publish Production Call</h2>
                <form onSubmit={handleCreateOpportunity} className="space-y-3">
                  <div>
                    <label htmlFor="opp-title" className="block text-xs text-[#A3A3A3] mb-1">
                      Role / Call Title *
                    </label>
                    <input
                      id="opp-title"
                      type="text"
                      required
                      value={oppTitle}
                      onChange={(e) => setOppTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="opp-cat" className="block text-xs text-[#A3A3A3] mb-1">
                        Category
                      </label>
                      <input
                        id="opp-cat"
                        type="text"
                        value={oppCategory}
                        onChange={(e) => setOppCategory(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="opp-loc" className="block text-xs text-[#A3A3A3] mb-1">
                        Location
                      </label>
                      <input
                        id="opp-loc"
                        type="text"
                        value={oppLocation}
                        onChange={(e) => setOppLocation(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="opp-dates" className="block text-xs text-[#A3A3A3] mb-1">
                        Shoot Dates
                      </label>
                      <input
                        id="opp-dates"
                        type="text"
                        value={oppDates}
                        onChange={(e) => setOppDates(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="opp-comp" className="block text-xs text-[#A3A3A3] mb-1">
                        Compensation
                      </label>
                      <input
                        id="opp-comp"
                        type="text"
                        value={oppComp}
                        onChange={(e) => setOppComp(e.target.value)}
                        className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="opp-desc" className="block text-xs text-[#A3A3A3] mb-1">
                      Brief &amp; Requirements *
                    </label>
                    <textarea
                      id="opp-desc"
                      rows={3}
                      required
                      value={oppDesc}
                      onChange={(e) => setOppDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                  >
                    Publish Call
                  </button>
                </form>
              </div>
              <div className="lg:col-span-7 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold">Published Opportunities</h2>
                <div className="divide-y divide-[#262626]">
                  {opportunities.map((o) => (
                    <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-mono text-[#FF4D00]">{o.reference}</div>
                        <div className="text-sm font-semibold">{o.title}</div>
                        <div className="text-xs text-[#A3A3A3]">
                          {o.location} · {o.shootDates}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums">
                        {o.applicationCount} applications
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Users & Roles */}
          {section === 'users' && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4 overflow-x-auto">
              <h2 className="font-display text-lg font-semibold">Registered Platform Accounts</h2>
              <table className="w-full text-left text-sm">
                <thead className="bg-[#1F1F1F]/50 border-b border-[#262626] text-xs font-mono text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-3">Name</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3">City</th>
                    <th className="py-3 px-3">Primary Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-3 font-medium">{u.fullName}</td>
                      <td className="py-3 px-3 font-mono text-xs text-[#A3A3A3]">{u.email}</td>
                      <td className="py-3 px-3 text-xs">
                        {u.city}, {u.state || 'Delta State'}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.roles[0]}
                          onChange={(e) =>
                            runAction(
                              () => api.updateUserRoles(u.id, [e.target.value as UserRole]),
                              `Updated role for ${u.email}.`
                            )
                          }
                          className="px-2.5 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                        >
                          <option value="client">Client</option>
                          <option value="registered_talent">Registered Talent</option>
                          <option value="represented_talent">Represented Talent</option>
                          <option value="independent_creative">Independent Creative</option>
                          <option value="crew_member">Production Crew</option>
                          <option value="equipment_vendor">Equipment Vendor</option>
                          <option value="project_manager">Project Manager</option>
                          <option value="creative_director">Creative Director</option>
                          <option value="production_manager">Production Manager</option>
                          <option value="finance_officer">Finance Officer</option>
                          <option value="studio_admin">Studio Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Audit Logs */}
          {section === 'audit-logs' && (
            <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Security &amp; Operational Audit Logs</h2>
              <div className="divide-y divide-[#262626]">
                {auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono text-[#FF4D00] mr-2">{log.action}</span>
                      <span className="text-[#FFFFFF]">{log.summary}</span>
                    </div>
                    <div className="font-mono text-[#A3A3A3] shrink-0">
                      {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* System Settings, Ecosystem Integration & Configurable Coverage */}
          {section === 'settings' && integrations && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold">
                    External Infrastructure &amp; Localization
                  </h2>
                  <p className="text-xs text-[#A3A3A3] leading-relaxed">
                    {integrations.ecosystemBoundary}
                  </p>
                  <div className="divide-y divide-[#262626] text-sm">
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">Active Persistence Mode</span>
                      <span className="font-mono text-xs text-[#FF4D00]">{integrations.databaseMode}</span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">Supabase Client SDK</span>
                      <span className="font-mono text-xs">
                        {integrations.supabaseClientReady ? 'Configured' : 'Awaiting VITE_SUPABASE_*'}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">Supabase Auth Verifier</span>
                      <span className="font-mono text-xs">
                        {integrations.supabaseAuthReady ? 'Configured' : 'Awaiting SUPABASE_ANON_KEY'}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">Supabase Server Admin</span>
                      <span className="font-mono text-xs">
                        {integrations.supabaseAdminReady ? 'Configured' : 'Awaiting SUPABASE_SERVICE_ROLE_KEY'}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">THRiLLZ UNIVERSE</span>
                      <span className="font-mono text-xs text-[#F59E0B]">
                        {integrations.parentEcosystemUrl}
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-[#A3A3A3]">Primary Operating Defaults</span>
                      <span className="font-mono text-xs">
                        {integrations.defaultCity}, {integrations.defaultState},{' '}
                        {integrations.defaultCountry} · {integrations.defaultCurrency} ·{' '}
                        {integrations.defaultTimezone}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Configurable Locations */}
                <div className="lg:col-span-6 bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold">
                    Delta State Launch Cities &amp; Service Hubs
                  </h2>
                  <div className="divide-y divide-[#262626] text-sm">
                    {locations.map((l) => (
                      <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                        <div className="whitespace-nowrap">
                          <span className="font-mono text-xs text-[#FF4D00] mr-2">
                            #{l.priority}
                          </span>
                          <span className="font-medium text-[#FFFFFF]">
                            {l.city}, {l.state}
                          </span>
                          <span className="text-xs text-[#A3A3A3] ml-1.5">({l.country})</span>
                        </div>
                        <span className="text-xs font-mono text-[#A3A3A3] sm:text-right">
                          {l.regionLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddLocation} className="pt-3 border-t border-[#262626] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        aria-label="New City"
                        placeholder="City"
                        value={locCity}
                        onChange={(e) => setLocCity(e.target.value)}
                        className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        required
                        aria-label="State"
                        placeholder="State"
                        value={locState}
                        onChange={(e) => setLocState(e.target.value)}
                        className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        required
                        aria-label="Country"
                        placeholder="Country"
                        value={locCountry}
                        onChange={(e) => setLocCountry(e.target.value)}
                        className="px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                      />
                      <select
                        aria-label="Location Tier"
                        value={locTier}
                        onChange={(e) =>
                          setLocTier(e.target.value as 'supported_expansion' | 'external_expansion')
                        }
                        className="px-2.5 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                      >
                        <option value="supported_expansion">Delta State Expansion</option>
                        <option value="external_expansion">External Expansion Hub</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        aria-label="Hub Label"
                        placeholder="Hub Label (e.g. Supported Expansion · Riverine Hub)"
                        value={locRegion}
                        onChange={(e) => setLocRegion(e.target.value)}
                        className="flex-1 min-w-[200px] px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-bold bg-[#FF4D00] text-[#0A0A0A] rounded-xl hover:bg-[#FF6624] transition-colors"
                      >
                        Add Service Hub
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Configurable Division-by-City Coverage Matrix */}
              <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Configurable Division-by-City Service Coverage
                  </h2>
                  <p className="text-xs text-[#A3A3A3] mt-1">
                    Toggle active division dispatch rules per city. Talent &amp; Equipment availability
                    on public pages also checks real verified talent and approved inventory locations.
                  </p>
                </div>
                {(() => {
                  const cities = Array.from(new Set(serviceCoverage.map((r) => r.city)));
                  const divisions = Array.from(new Set(serviceCoverage.map((r) => r.divisionSlug)));
                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#1F1F1F]/50 border-b border-[#262626] font-mono text-[#A3A3A3]">
                          <tr>
                            <th className="py-3 px-3 whitespace-nowrap">Division</th>
                            {cities.map((city) => (
                              <th key={city} className="py-3 px-3 whitespace-nowrap">
                                {city}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262626]">
                          {divisions.map((divSlug) => (
                            <tr key={divSlug} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3.5 px-3 font-mono text-[#FFFFFF] whitespace-nowrap">
                                {DIVISION_LABELS[divSlug] || divSlug}
                              </td>
                              {cities.map((city) => {
                                const rule = serviceCoverage.find(
                                  (r) => r.divisionSlug === divSlug && r.city === city
                                );
                                if (!rule) {
                                  return (
                                    <td key={city} className="py-3.5 px-3 font-mono text-[#A3A3A3]/50">
                                      —
                                    </td>
                                  );
                                }
                                return (
                                  <td key={city} className="py-3.5 px-3">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        runAction(
                                          () =>
                                            api.updateServiceCoverage({
                                              divisionSlug: rule.divisionSlug,
                                              city: rule.city,
                                              active: !rule.active,
                                            }),
                                          `${DIVISION_LABELS[rule.divisionSlug] || rule.divisionSlug} in ${rule.city} set to ${!rule.active ? 'Active' : 'On Request / Inactive'}.`
                                        )
                                      }
                                      title={rule.notes}
                                      className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap ${
                                        rule.active
                                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                                          : 'bg-[#0A0A0A] text-[#A3A3A3] border-[#262626] hover:text-[#FFFFFF] hover:border-[#FF4D00]/40'
                                      }`}
                                    >
                                      {rule.active ? 'Active' : 'On Request'}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              {/* THRiLLZ Ecosystem Integration Readiness */}
              {ecosystem && (
                <div className="bg-[#121212] border border-[#262626] rounded-xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-semibold">
                        THRiLLZ UNIVERSE Integration Architecture ({ecosystem.parentUrl})
                      </h2>
                      <p className="text-xs text-[#A3A3A3] mt-0.5">
                        Honest readiness ledger separating implemented Studio contracts from hooks
                        awaiting shared credentials or parent repository access.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-[#F59E0B]">
                      Shared Auth: {ecosystem.sharedAuthReady ? 'Live' : 'Prepared Contract'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t border-[#262626]">
                    {ecosystem.hooks.map((hook) => (
                      <div
                        key={hook.id}
                        className="py-4 border-b border-[#1F1F1F] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-[#FFFFFF]">{hook.title}</span>
                          <span
                            className={`text-xs font-mono whitespace-nowrap ${
                              hook.status === 'implemented_contract'
                                ? 'text-emerald-400'
                                : hook.status === 'prepared_pending_shared_env'
                                ? 'text-[#F59E0B]'
                                : 'text-[#A3A3A3]'
                            }`}
                          >
                            {hook.status === 'implemented_contract'
                              ? 'Implemented Contract'
                              : hook.status === 'prepared_pending_shared_env'
                              ? 'Prepared · Pending Env'
                              : 'Needs Parent Repo Access'}
                          </span>
                        </div>
                        <p className="text-xs text-[#A3A3A3] leading-relaxed">{hook.summary}</p>
                        <p className="text-xs font-mono text-[#A3A3A3]/75">{hook.notes}</p>
                      </div>
                    ))}
                  </div>

                  <ul className="pt-2 space-y-1 text-xs text-[#A3A3A3]">
                    {ecosystem.repositoryAccessNotes.map((note) => (
                      <li key={note}>• {note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </WorkspaceLayout>
  );
}
