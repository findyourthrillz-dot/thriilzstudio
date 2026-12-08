export type UserRole =
  | 'public_visitor'
  | 'client'
  | 'registered_talent'
  | 'represented_talent'
  | 'independent_creative'
  | 'crew_member'
  | 'equipment_vendor'
  | 'project_manager'
  | 'creative_director'
  | 'production_manager'
  | 'finance_officer'
  | 'studio_admin'
  | 'super_admin';

export type DivisionSlug =
  | 'production'
  | 'creative-strategy'
  | 'talent'
  | 'equipment'
  | 'experiences';

export type CurrencyCode = 'NGN' | 'USD' | 'GBP' | 'EUR';

export type LaunchCityTier =
  | 'primary_launch'
  | 'simultaneous_launch'
  | 'supported_expansion'
  | 'external_expansion';

export type CoverageMode = 'full_unit' | 'remote_hybrid' | 'location_derived' | 'on_request';

export interface DivisionCityCoverage {
  id: string;
  divisionSlug: DivisionSlug;
  city: string;
  active: boolean;
  mode: CoverageMode;
  notes: string;
}

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'proposal_sent'
  | 'negotiation'
  | 'won'
  | 'lost';

export type ProjectStatus =
  | 'enquiry'
  | 'briefing'
  | 'proposal'
  | 'approved'
  | 'pre_production'
  | 'production'
  | 'post_production'
  | 'client_review'
  | 'completed'
  | 'on_hold'
  | 'cancelled';

export type TalentRepresentationStatus =
  | 'registered'
  | 'verified'
  | 'represented'
  | 'independent';

export type RentalStatus =
  | 'enquiry'
  | 'pending_approval'
  | 'quotation'
  | 'awaiting_payment'
  | 'confirmed'
  | 'checked_out'
  | 'returned'
  | 'completed'
  | 'cancelled';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ServiceDivision {
  id: string;
  number: string;
  slug: DivisionSlug;
  title: string;
  shortTitle: string;
  summary: string;
  philosophy: string;
  services: string[];
  capabilities: string[];
  deliverables: string[];
  heroImage: string;
}

export interface PublicUser {
  id: string;
  authUserId?: string;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  state?: string;
  country: string;
  organisationName?: string;
  thrillzUserId?: string;
  emailVerifiedAt?: string;
  roles: UserRole[];
  avatarUrl?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  category:
    | 'Video Projects'
    | 'Photography'
    | 'Commercials'
    | 'Campaigns'
    | 'Documentaries'
    | 'Events'
    | 'Brand Activations'
    | 'Original Productions';
  divisionSlug: DivisionSlug;
  year: number;
  location: string;
  summary: string;
  challenge: string;
  execution: string;
  outcomeMetrics: string[];
  credits: { role: string; name: string }[];
  coverImage: string;
  featured: boolean;
  published: boolean;
  createdAt: string;
}

export interface TalentPublicProfile {
  id: string;
  slug: string;
  userId: string;
  displayName: string;
  category: string;
  representationStatus: TalentRepresentationStatus;
  verified: boolean;
  city: string;
  state?: string;
  country: string;
  bio: string;
  skills: string[];
  experienceYears: number;
  availabilityStatus: 'available' | 'booked' | 'on_location' | 'unavailable';
  portfolioHighlights: { title: string; format: string; year: number }[];
  socialLinks: { platform: string; handle: string }[];
  portraitUrl?: string;
  thrillzPartnerId?: string;
  featured: boolean;
}

export interface TalentPrivateRecord extends TalentPublicProfile {
  email: string;
  phone: string;
  dayRateMinor?: number;
  currency: CurrencyCode;
  agreementSigned: boolean;
  screeningNotes?: string;
}

export interface EquipmentItem {
  id: string;
  slug: string;
  name: string;
  category:
    | 'Cameras'
    | 'Lenses'
    | 'Lighting'
    | 'Audio Equipment'
    | 'Video Equipment'
    | 'Grip Equipment'
    | 'Production Accessories'
    | 'Studio Equipment'
    | 'Other Resources';
  ownershipType: 'studio_owned' | 'partner_vendor';
  ownerName: string;
  ownerUserId?: string;
  thrillzVendorId?: string;
  approvalStatus: ApprovalStatus;
  condition: 'mint' | 'good' | 'maintenance_required';
  dailyRateMinor: number;
  securityDepositMinor: number;
  currency: CurrencyCode;
  locationCity: string;
  specs: string[];
  description: string;
  imageUrl: string;
  maintenanceWindows: { startDate: string; endDate: string; reason: string }[];
  confirmedBookings: { startDate: string; endDate: string; reference: string }[];
}

export interface OpportunityRecord {
  id: string;
  reference: string;
  title: string;
  divisionSlug: DivisionSlug;
  category: string;
  location: string;
  shootDates: string;
  compensationLabel: string;
  description: string;
  requirements: string[];
  status: 'open' | 'shortlisting' | 'closed';
  applicationCount: number;
  createdAt: string;
}

export interface OpportunityApplication {
  id: string;
  opportunityId: string;
  userId: string;
  applicantName: string;
  applicantRole: UserRole;
  note: string;
  status: 'submitted' | 'shortlisted' | 'selected' | 'declined';
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  reference: string;
  fullName: string;
  email: string;
  phone: string;
  organisationName: string;
  isThrillzBusiness?: boolean;
  thrillzBusinessId?: string;
  thrillzBusinessName?: string;
  divisionSlug: DivisionSlug;
  serviceInterest: string;
  city: string;
  state?: string;
  country: string;
  budgetRange: string;
  currency: CurrencyCode;
  targetDate: string;
  briefSummary: string;
  leadStatus: LeadStatus;
  assignedManagerName?: string;
  internalNotes?: string;
  submittedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  reference: string;
  title: string;
  clientUserId?: string;
  clientName: string;
  divisionSlug: DivisionSlug;
  category: string;
  projectManagerName: string;
  status: ProjectStatus;
  budgetMinor: number;
  currency: CurrencyCode;
  startDate: string;
  targetCompletionDate: string;
  city: string;
  state?: string;
  milestones: { id: string; title: string; dueDate: string; completed: boolean }[];
  deliverables: { id: string; title: string; status: 'pending' | 'in_review' | 'approved' }[];
  assignedCrewIds: string[];
  assignedTalentIds: string[];
  createdAt: string;
}

export interface RentalRequestRecord {
  id: string;
  reference: string;
  equipmentId: string;
  equipmentName: string;
  locationCity?: string;
  requesterUserId?: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  startDate: string;
  endDate: string;
  days: number;
  estimatedRentalMinor: number;
  securityDepositMinor: number;
  totalQuotedMinor: number;
  currency: CurrencyCode;
  status: RentalStatus;
  projectNotes: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'enquiry' | 'project' | 'booking' | 'opportunity' | 'rental' | 'system';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRoles: UserRole[];
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface ServiceLocationSetting {
  id: string;
  city: string;
  state: string;
  country: string;
  regionLabel: string;
  priority: number;
  tier: LaunchCityTier;
  active: boolean;
}

export interface SystemIntegrationStatus {
  databaseMode: 'local_persistent_store' | 'supabase_postgres';
  supabaseConfigured: boolean;
  supabaseClientReady: boolean;
  supabaseAuthReady: boolean;
  supabaseAdminReady: boolean;
  googleMapsConfigured: boolean;
  emailProviderConfigured: boolean;
  paymentGatewayConfigured: boolean;
  defaultCity: string;
  defaultState: string;
  defaultCountry: string;
  defaultCurrency: CurrencyCode;
  defaultTimezone: string;
  parentEcosystemUrl: string;
  ecosystemBoundary: string;
}
