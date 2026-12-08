import { supabase } from '../lib/supabase';
import type {
  AuditLogRecord,
  DivisionCityCoverage,
  DivisionSlug,
  EnquiryRecord,
  EquipmentItem,
  NotificationRecord,
  OpportunityApplication,
  OpportunityRecord,
  PortfolioProject,
  ProjectRecord,
  PublicUser,
  RentalRequestRecord,
  ServiceDivision,
  ServiceLocationSetting,
  SystemIntegrationStatus,
  TalentPrivateRecord,
  TalentPublicProfile,
  UserRole,
} from '../shared/types';
import type { EcosystemBridgeStatus } from '../../server/services/ecosystemBridge';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function getActiveAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  } catch {
    return null;
  }
}

async function request<T>(url: string, options?: RequestInit, retryAfterRefresh = true): Promise<T> {
  const token = await getActiveAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string> | undefined) || {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers,
  });

  if (res.status === 401 && retryAfterRefresh && supabase && token) {
    const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({
      data: { session: null },
    }));
    if (refreshed.session?.access_token && refreshed.session.access_token !== token) {
      return request<T>(
        url,
        {
          ...options,
          headers: {
            ...(options?.headers || {}),
            Authorization: `Bearer ${refreshed.session.access_token}`,
          },
        },
        false
      );
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed (${res.status})`,
      res.status,
      typeof data.code === 'string' ? data.code : undefined
    );
  }
  return data as T;
}

export interface AuthMeResponse {
  user: PublicUser | null;
  onboardingRequired?: boolean;
  hasMetadataDraft?: boolean;
  authIdentity?: {
    id: string;
    email: string;
    emailConfirmed: boolean;
    fullName?: string;
  };
  supabaseAuthReady?: boolean;
}

export interface PublicOverviewResponse {
  divisions: ServiceDivision[];
  featuredPortfolio: PortfolioProject[];
  allPublishedCount: number;
  featuredTalent: TalentPublicProfile[];
  featuredEquipment: EquipmentItem[];
  openOpportunities: OpportunityRecord[];
  serviceLocations: ServiceLocationSetting[];
  serviceCoverage: DivisionCityCoverage[];
  ecosystem: EcosystemBridgeStatus;
}

export interface CoverageMatrixItem {
  divisionSlug: DivisionSlug;
  divisionTitle: string;
  cities: {
    city: string;
    state: string;
    tier: string;
    available: boolean;
    mode: string;
    reason: string;
    matchingCount?: number;
  }[];
}

export interface PublicCoverageResponse {
  serviceLocations: ServiceLocationSetting[];
  serviceCoverage: DivisionCityCoverage[];
  matrix: CoverageMatrixItem[];
}

export interface DashboardSummaryResponse {
  user: PublicUser;
  enquiries: EnquiryRecord[];
  projects: ProjectRecord[];
  talentProfile: TalentPrivateRecord | null;
  equipment: EquipmentItem[];
  rentals: RentalRequestRecord[];
  opportunities: OpportunityRecord[];
  applications: OpportunityApplication[];
  notifications: NotificationRecord[];
  serviceLocations?: ServiceLocationSetting[];
}

export interface AdminOverviewResponse {
  kpis: {
    totalClients: number;
    activeProjects: number;
    newEnquiries: number;
    pendingTalents: number;
    pendingEquipment: number;
    pendingRentals: number;
    publishedPortfolio: number;
    totalPipelineMinor: number | null;
    thrillzBusinessLeads?: number;
  };
  recentActivity: AuditLogRecord[];
  integrations: SystemIntegrationStatus;
  ecosystem?: EcosystemBridgeStatus;
}

export const api = {
  // Public
  getPublicOverview: () => request<PublicOverviewResponse>('/api/public/overview'),
  getPublicCoverage: () => request<PublicCoverageResponse>('/api/public/coverage'),
  getDivisions: () =>
    request<{ divisions: ServiceDivision[]; serviceCoverage: DivisionCityCoverage[] }>('/api/public/divisions'),
  getPortfolio: (category?: string, division?: string, city?: string) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (division) params.set('division', division);
    if (city) params.set('city', city);
    const qs = params.toString();
    return request<{ items: PortfolioProject[] }>(`/api/public/portfolio${qs ? `?${qs}` : ''}`);
  },
  getPortfolioBySlug: (slug: string) =>
    request<{ item: PortfolioProject }>(`/api/public/portfolio/${encodeURIComponent(slug)}`),
  getPublicTalent: (status?: string, city?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (city) params.set('city', city);
    const qs = params.toString();
    return request<{ items: TalentPublicProfile[] }>(`/api/public/talent${qs ? `?${qs}` : ''}`);
  },
  getTalentBySlug: (slug: string) =>
    request<{ item: TalentPublicProfile }>(`/api/public/talent/${encodeURIComponent(slug)}`),
  getPublicEquipment: (category?: string, city?: string) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (city) params.set('city', city);
    const qs = params.toString();
    return request<{ items: EquipmentItem[] }>(`/api/public/equipment${qs ? `?${qs}` : ''}`);
  },
  getEquipmentBySlug: (slug: string) =>
    request<{ item: EquipmentItem }>(`/api/public/equipment/${encodeURIComponent(slug)}`),
  getOpportunities: () => request<{ items: OpportunityRecord[] }>('/api/public/opportunities'),
  submitEnquiry: (payload: Record<string, unknown>) =>
    request<{ enquiry: EnquiryRecord }>('/api/public/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitRentalRequest: (payload: Record<string, unknown>) =>
    request<{ rental: RentalRequestRecord }>('/api/public/rentals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Shared Supabase Auth & Studio Onboarding
  me: (accessToken?: string) =>
    request<AuthMeResponse>(
      '/api/auth/me',
      accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined
    ),
  completeOnboarding: (payload: Record<string, unknown>, accessToken?: string) =>
    request<{ user: PublicUser; alreadyOnboarded?: boolean }>(
      '/api/auth/onboarding',
      {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      }
    ),
  logAuthAuditEvent: (event: 'signed_in' | 'password_updated' | 'signed_out') =>
    request<{ ok: boolean }>('/api/auth/audit-event', {
      method: 'POST',
      body: JSON.stringify({ event }),
    }),

  // Dashboard
  getDashboardSummary: () => request<DashboardSummaryResponse>('/api/dashboard/summary'),
  updateProfile: (payload: Record<string, unknown>) =>
    request<{ user: PublicUser; talentProfile: TalentPrivateRecord | null }>('/api/dashboard/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  applyToOpportunity: (opportunityId: string, note: string) =>
    request<{ application: OpportunityApplication }>(
      `/api/dashboard/opportunities/${encodeURIComponent(opportunityId)}/apply`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      }
    ),
  approveDeliverable: (projectId: string, deliverableId: string) =>
    request<{ project: ProjectRecord }>(
      `/api/dashboard/deliverables/${encodeURIComponent(projectId)}/${encodeURIComponent(deliverableId)}/approve`,
      { method: 'POST' }
    ),
  submitVendorEquipment: (payload: Record<string, unknown>) =>
    request<{ equipment: EquipmentItem }>('/api/dashboard/vendor/equipment', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getNotifications: () => request<{ items: NotificationRecord[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    request<{ notification: NotificationRecord }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    }),

  // Admin
  getAdminOverview: () => request<AdminOverviewResponse>('/api/admin/overview'),
  getAdminEnquiries: (city?: string) =>
    request<{ items: EnquiryRecord[] }>(
      `/api/admin/enquiries${city && city !== 'all' ? `?city=${encodeURIComponent(city)}` : ''}`
    ),
  updateEnquiry: (id: string, payload: Record<string, unknown>) =>
    request<{ enquiry: EnquiryRecord }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getAdminTalents: (city?: string) =>
    request<{ items: TalentPrivateRecord[] }>(
      `/api/admin/talents${city && city !== 'all' ? `?city=${encodeURIComponent(city)}` : ''}`
    ),
  updateTalentStatus: (id: string, payload: Record<string, unknown>) =>
    request<{ talent: TalentPrivateRecord }>(
      `/api/admin/talents/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    ),
  getAdminEquipment: (city?: string) =>
    request<{ items: EquipmentItem[] }>(
      `/api/admin/equipment${city && city !== 'all' ? `?city=${encodeURIComponent(city)}` : ''}`
    ),
  updateEquipmentApproval: (id: string, approvalStatus: 'pending' | 'approved' | 'rejected') =>
    request<{ equipment: EquipmentItem }>(
      `/api/admin/equipment/${encodeURIComponent(id)}/approval`,
      { method: 'PATCH', body: JSON.stringify({ approvalStatus }) }
    ),
  getAdminRentals: (city?: string) =>
    request<{ items: RentalRequestRecord[] }>(
      `/api/admin/rentals${city && city !== 'all' ? `?city=${encodeURIComponent(city)}` : ''}`
    ),
  updateRentalStatus: (id: string, status: string) =>
    request<{ rental: RentalRequestRecord }>(
      `/api/admin/rentals/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    ),
  getAdminProjects: (city?: string) =>
    request<{ items: ProjectRecord[] }>(
      `/api/admin/projects${city && city !== 'all' ? `?city=${encodeURIComponent(city)}` : ''}`
    ),
  updateProjectStatus: (id: string, status: string) =>
    request<{ project: ProjectRecord }>(`/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getAdminPortfolio: () => request<{ items: PortfolioProject[] }>('/api/admin/portfolio'),
  createPortfolioEntry: (payload: Record<string, unknown>) =>
    request<{ item: PortfolioProject }>('/api/admin/portfolio', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePortfolioEntry: (id: string, payload: Record<string, unknown>) =>
    request<{ item: PortfolioProject }>(`/api/admin/portfolio/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getAdminOpportunities: () =>
    request<{ items: OpportunityRecord[]; applications: OpportunityApplication[] }>(
      '/api/admin/opportunities'
    ),
  createOpportunity: (payload: Record<string, unknown>) =>
    request<{ opportunity: OpportunityRecord }>('/api/admin/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAdminUsers: () => request<{ items: PublicUser[] }>('/api/admin/users'),
  updateUserRoles: (id: string, roles: UserRole[]) =>
    request<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(id)}/roles`, {
      method: 'PATCH',
      body: JSON.stringify({ roles }),
    }),
  getAuditLogs: () => request<{ items: AuditLogRecord[] }>('/api/admin/audit-logs'),
  getAdminSettings: () =>
    request<{
      integrations: SystemIntegrationStatus;
      ecosystem: EcosystemBridgeStatus;
      serviceLocations: ServiceLocationSetting[];
      serviceCoverage: DivisionCityCoverage[];
    }>('/api/admin/settings'),
  addServiceLocation: (payload: {
    city: string;
    state?: string;
    country: string;
    regionLabel: string;
    tier?: string;
  }) =>
    request<{ location: ServiceLocationSetting }>('/api/admin/settings/locations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateServiceCoverage: (payload: {
    divisionSlug: DivisionSlug;
    city: string;
    active: boolean;
    notes?: string;
  }) =>
    request<{ rule: DivisionCityCoverage }>('/api/admin/settings/coverage', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
