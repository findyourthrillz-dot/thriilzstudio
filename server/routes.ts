import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import {
  calculateRentalQuote,
  canAccessAdminConsole,
  canTransitionRentalStatus,
  canTransitionTalentStatus,
  DEFAULT_LAUNCH_CITY,
  DEFAULT_LAUNCH_STATE,
  evaluateDivisionCityAvailability,
  hasDateRangeOverlap,
  hasPermission,
  isValidEmail,
  isValidNigerianOrIntlPhone,
  matchesCityFilter,
  resolveLaunchCityPriority,
  SELF_REGISTRATION_ROLES,
} from '../src/shared/domain';
import type {
  ApprovalStatus,
  CurrencyCode,
  DivisionSlug,
  LaunchCityTier,
  LeadStatus,
  PortfolioProject,
  ProjectStatus,
  RentalStatus,
  TalentPrivateRecord,
  TalentPublicProfile,
  TalentRepresentationStatus,
  UserRole,
} from '../src/shared/types';
import {
  clearSessionCookie,
  hashPassword,
  parseCookies,
  requireAuth,
  requirePermission,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth';
import { appendAuditLog, loadDb, sanitizeUser, saveDb } from './store';
import { getIntegrationStatus } from './supabaseStatus';
import { getEcosystemBridgeStatus } from './services/ecosystemBridge';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function toPublicTalent(t: TalentPrivateRecord): TalentPublicProfile {
  const {
    email: _e,
    phone: _p,
    dayRateMinor: _d,
    agreementSigned: _a,
    screeningNotes: _s,
    ...pub
  } = t;
  return pub;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function createApiRouter() {
  const router = express.Router();

  // Attach authenticated user from signed HTTP-only cookie if valid
  router.use((req: AuthenticatedRequest, _res, next) => {
    const cookies = parseCookies(req.headers.cookie);
    const payload = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    if (payload) {
      const db = loadDb();
      const user = db.users.find((u) => u.id === payload.userId && u.status === 'active');
      if (user) {
        req.currentUser = sanitizeUser(user);
      }
    }
    next();
  });

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'thrillz-creative-studio',
      integrations: getIntegrationStatus(),
      ecosystem: getEcosystemBridgeStatus(),
    });
  });

  // --------------------------------------------------------------------------
  // PUBLIC ROUTES
  // --------------------------------------------------------------------------
  router.get('/public/overview', (_req, res) => {
    const db = loadDb();
    const sortedLocations = [...db.serviceLocations]
      .filter((l) => l.active)
      .sort((a, b) => a.priority - b.priority);
    res.json({
      divisions: db.divisions,
      featuredPortfolio: db.portfolio.filter((p) => p.published && p.featured).slice(0, 3),
      allPublishedCount: db.portfolio.filter((p) => p.published).length,
      featuredTalent: db.talents.filter((t) => t.verified && t.featured).map(toPublicTalent),
      featuredEquipment: db.equipment.filter((e) => e.approvalStatus === 'approved').slice(0, 3),
      openOpportunities: db.opportunities.filter((o) => o.status !== 'closed').slice(0, 3),
      serviceLocations: sortedLocations,
      serviceCoverage: db.serviceCoverage,
      ecosystem: getEcosystemBridgeStatus(),
    });
  });

  router.get('/public/coverage', (_req, res) => {
    const db = loadDb();
    const activeLocations = [...db.serviceLocations]
      .filter((l) => l.active)
      .sort((a, b) => a.priority - b.priority);
    const publicTalents = db.talents.filter((t) => t.verified).map(toPublicTalent);
    const approvedEquipment = db.equipment.filter((e) => e.approvalStatus === 'approved');

    const matrix = db.divisions.map((div) => ({
      divisionSlug: div.slug,
      divisionTitle: div.title,
      cities: activeLocations.map((loc) => ({
        city: loc.city,
        state: loc.state,
        tier: loc.tier,
        ...evaluateDivisionCityAvailability(
          div.slug,
          loc.city,
          db.serviceCoverage,
          publicTalents,
          approvedEquipment
        ),
      })),
    }));

    res.json({
      serviceLocations: activeLocations,
      serviceCoverage: db.serviceCoverage,
      matrix,
    });
  });

  router.get('/public/divisions', (_req, res) => {
    const db = loadDb();
    res.json({ divisions: db.divisions, serviceCoverage: db.serviceCoverage });
  });

  router.get('/public/portfolio', (req, res) => {
    const db = loadDb();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const division = typeof req.query.division === 'string' ? req.query.division : '';
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    let items = db.portfolio.filter((p) => p.published);
    if (category && category !== 'All') {
      items = items.filter((p) => p.category === category);
    }
    if (division && division !== 'all') {
      items = items.filter((p) => p.divisionSlug === division);
    }
    if (city && city !== 'all') {
      items = items.filter((p) => matchesCityFilter(p.location, city));
    }
    res.json({ items });
  });

  router.get('/public/portfolio/:slug', (req, res) => {
    const db = loadDb();
    const item = db.portfolio.find((p) => p.slug === req.params.slug && p.published);
    if (!item) {
      res.status(404).json({ error: 'Portfolio project not found.' });
      return;
    }
    res.json({ item });
  });

  router.get('/public/talent', (req, res) => {
    const db = loadDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    let items = db.talents.filter((t) => t.verified).map(toPublicTalent);
    if (status && status !== 'all') {
      items = items.filter((t) => t.representationStatus === status);
    }
    if (city && city !== 'all') {
      items = items.filter((t) => matchesCityFilter(t.city, city));
    }
    res.json({ items });
  });

  router.get('/public/talent/:slug', (req, res) => {
    const db = loadDb();
    const item = db.talents.find((t) => t.slug === req.params.slug && t.verified);
    if (!item) {
      res.status(404).json({ error: 'Talent profile not found or awaiting verification.' });
      return;
    }
    res.json({ item: toPublicTalent(item) });
  });

  router.get('/public/equipment', (req, res) => {
    const db = loadDb();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    let items = db.equipment.filter((e) => e.approvalStatus === 'approved');
    if (category && category !== 'All') {
      items = items.filter((e) => e.category === category);
    }
    if (city && city !== 'all') {
      items = items.filter((e) => matchesCityFilter(e.locationCity, city));
    }
    res.json({ items });
  });

  router.get('/public/equipment/:slug', (req, res) => {
    const db = loadDb();
    const item = db.equipment.find(
      (e) => e.slug === req.params.slug && e.approvalStatus === 'approved'
    );
    if (!item) {
      res.status(404).json({ error: 'Equipment item not found or not yet approved.' });
      return;
    }
    res.json({ item });
  });

  router.get('/public/opportunities', (_req, res) => {
    const db = loadDb();
    res.json({
      items: db.opportunities.filter((o) => o.status !== 'closed'),
    });
  });

  router.post('/public/enquiries', (req: AuthenticatedRequest, res: Response) => {
    const ipKey = `enq:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 20, 60_000)) {
      res.status(429).json({ error: 'Too many enquiry submissions. Please wait a minute.' });
      return;
    }

    const {
      fullName,
      email,
      phone,
      organisationName,
      isThrillzBusiness,
      thrillzBusinessId,
      thrillzBusinessName,
      divisionSlug,
      serviceInterest,
      city,
      state,
      country,
      budgetRange,
      currency,
      targetDate,
      briefSummary,
    } = req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !isValidEmail(email) ||
      typeof phone !== 'string' ||
      !isValidNigerianOrIntlPhone(phone) ||
      typeof briefSummary !== 'string' ||
      briefSummary.trim().length < 15
    ) {
      res.status(400).json({
        error:
          'Please provide a valid name, email, Nigerian or international phone number, and project brief (at least 15 characters).',
      });
      return;
    }

    const allowedDivisions: DivisionSlug[] = [
      'production',
      'creative-strategy',
      'talent',
      'equipment',
      'experiences',
    ];
    const safeDivision: DivisionSlug = allowedDivisions.includes(divisionSlug)
      ? divisionSlug
      : 'production';
    const allowedCurrencies: CurrencyCode[] = ['NGN', 'USD', 'GBP', 'EUR'];
    const safeCurrency: CurrencyCode = allowedCurrencies.includes(currency) ? currency : 'NGN';

    const db = loadDb();
    const now = new Date().toISOString();
    const reference = `ENQ-${new Date().getFullYear()}-${String(db.enquiries.length + 101).padStart(3, '0')}`;
    const resolvedCity = typeof city === 'string' && city.trim() ? city.trim() : DEFAULT_LAUNCH_CITY;
    const resolvedState = typeof state === 'string' && state.trim() ? state.trim() : DEFAULT_LAUNCH_STATE;

    const record = {
      id: `enq-${crypto.randomUUID().slice(0, 8)}`,
      reference,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      organisationName:
        typeof organisationName === 'string' && organisationName.trim()
          ? organisationName.trim()
          : 'Independent / Personal',
      isThrillzBusiness: Boolean(isThrillzBusiness || thrillzBusinessName || thrillzBusinessId),
      thrillzBusinessId:
        typeof thrillzBusinessId === 'string' && thrillzBusinessId.trim()
          ? thrillzBusinessId.trim()
          : undefined,
      thrillzBusinessName:
        typeof thrillzBusinessName === 'string' && thrillzBusinessName.trim()
          ? thrillzBusinessName.trim()
          : undefined,
      divisionSlug: safeDivision,
      serviceInterest:
        typeof serviceInterest === 'string' && serviceInterest.trim()
          ? serviceInterest.trim()
          : safeDivision,
      city: resolvedCity,
      state: resolvedState,
      country: typeof country === 'string' && country.trim() ? country.trim() : 'Nigeria',
      budgetRange:
        typeof budgetRange === 'string' && budgetRange.trim() ? budgetRange.trim() : 'To be scoped',
      currency: safeCurrency,
      targetDate: typeof targetDate === 'string' ? targetDate.trim() : '',
      briefSummary: briefSummary.trim(),
      leadStatus: 'new' as LeadStatus,
      submittedByUserId: req.currentUser?.id,
      createdAt: now,
      updatedAt: now,
    };

    db.enquiries.unshift(record);
    for (const admin of db.users.filter((u) =>
      u.roles.some((r) => r === 'studio_admin' || r === 'super_admin')
    )) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: admin.id,
        title: `New Studio Enquiry (${reference}) · ${record.city}`,
        body: `${record.fullName} (${record.organisationName}) enquired under ${record.divisionSlug}${record.isThrillzBusiness ? ' [THRiLLZ Ecosystem Business]' : ''}.`,
        category: 'enquiry',
        read: false,
        link: '/admin/clients',
        createdAt: now,
      });
    }
    appendAuditLog(
      db,
      {
        id: req.currentUser?.id || 'public-visitor',
        email: record.email,
        roles: req.currentUser?.roles || ['public_visitor'],
      },
      'ENQUIRY_SUBMITTED',
      'enquiry',
      record.id,
      `Submitted ${reference} (${record.city}) for ${record.divisionSlug}`
    );
    saveDb(db);

    res.status(201).json({ enquiry: record });
  });

  router.post('/public/rentals', (req: AuthenticatedRequest, res: Response) => {
    const {
      equipmentId,
      requesterName,
      requesterEmail,
      requesterPhone,
      startDate,
      endDate,
      projectNotes,
    } = req.body ?? {};

    if (
      typeof equipmentId !== 'string' ||
      typeof requesterName !== 'string' ||
      requesterName.trim().length < 2 ||
      typeof requesterEmail !== 'string' ||
      !isValidEmail(requesterEmail) ||
      typeof requesterPhone !== 'string' ||
      !isValidNigerianOrIntlPhone(requesterPhone) ||
      typeof startDate !== 'string' ||
      typeof endDate !== 'string'
    ) {
      res.status(400).json({
        error: 'Please complete valid contact details (NG/intl phone) and rental date range.',
      });
      return;
    }

    const db = loadDb();
    const item = db.equipment.find(
      (e) => e.id === equipmentId && e.approvalStatus === 'approved'
    );
    if (!item) {
      res.status(404).json({ error: 'Approved equipment item not found.' });
      return;
    }

    const quote = calculateRentalQuote(
      item.dailyRateMinor,
      item.securityDepositMinor,
      startDate,
      endDate
    );
    if (!quote) {
      res.status(400).json({ error: 'End date must be on or after start date.' });
      return;
    }

    const bookingConflict = item.confirmedBookings.find((b) =>
      hasDateRangeOverlap(startDate, endDate, b.startDate, b.endDate)
    );
    if (bookingConflict) {
      res.status(409).json({
        error: `Selected dates conflict with confirmed booking ${bookingConflict.reference} (${bookingConflict.startDate} to ${bookingConflict.endDate}).`,
      });
      return;
    }

    const maintenanceConflict = item.maintenanceWindows.find((m) =>
      hasDateRangeOverlap(startDate, endDate, m.startDate, m.endDate)
    );
    if (maintenanceConflict) {
      res.status(409).json({
        error: `Selected dates overlap scheduled maintenance (${maintenanceConflict.startDate} to ${maintenanceConflict.endDate}: ${maintenanceConflict.reason}).`,
      });
      return;
    }

    const now = new Date().toISOString();
    const reference = `RNT-${new Date().getFullYear()}-${String(db.rentals.length + 101).padStart(3, '0')}`;
    const rental = {
      id: `rnt-${crypto.randomUUID().slice(0, 8)}`,
      reference,
      equipmentId: item.id,
      equipmentName: item.name,
      locationCity: item.locationCity,
      requesterUserId: req.currentUser?.id,
      requesterName: requesterName.trim(),
      requesterEmail: requesterEmail.trim().toLowerCase(),
      requesterPhone: requesterPhone.trim(),
      startDate,
      endDate,
      days: quote.days,
      estimatedRentalMinor: quote.subtotalMinor,
      securityDepositMinor: quote.securityDepositMinor,
      totalQuotedMinor: quote.totalPayableMinor,
      currency: item.currency,
      status: 'pending_approval' as RentalStatus,
      projectNotes: typeof projectNotes === 'string' ? projectNotes.trim() : '',
      createdAt: now,
    };

    db.rentals.unshift(rental);
    appendAuditLog(
      db,
      {
        id: req.currentUser?.id || 'public-visitor',
        email: rental.requesterEmail,
        roles: req.currentUser?.roles || ['public_visitor'],
      },
      'RENTAL_REQUEST_CREATED',
      'rental_request',
      rental.id,
      `Created rental enquiry ${reference} for ${item.name} in ${item.locationCity} (${startDate} to ${endDate})`
    );
    saveDb(db);

    res.status(201).json({ rental, quote });
  });

  // --------------------------------------------------------------------------
  // AUTHENTICATION ROUTES
  // --------------------------------------------------------------------------
  router.get('/auth/me', (req: AuthenticatedRequest, res) => {
    res.json({ user: req.currentUser || null });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const ipKey = `login:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 30, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }

    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.status !== 'active') {
      res.status(403).json({ error: 'Account is suspended. Contact studio administration.' });
      return;
    }

    setSessionCookie(res, user.id);
    appendAuditLog(
      db,
      { id: user.id, email: user.email, roles: user.roles },
      'USER_SIGNED_IN',
      'user',
      user.id,
      `Signed in to ${user.roles.join(', ')}`
    );
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  router.post('/auth/register', (req: Request, res: Response) => {
    const {
      fullName,
      email,
      password,
      phone,
      city,
      state,
      country,
      organisationName,
      thrillzUserId,
      accountType,
      talentCategory,
    } = req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !isValidEmail(email) ||
      typeof password !== 'string' ||
      password.length < 8 ||
      typeof phone !== 'string' ||
      !isValidNigerianOrIntlPhone(phone)
    ) {
      res.status(400).json({
        error:
          'Valid full name, email, password (8+ chars), and Nigerian or international phone are required.',
      });
      return;
    }

    if (typeof accountType !== 'string' || !SELF_REGISTRATION_ROLES.includes(accountType as UserRole)) {
      res.status(403).json({
        error: 'Invalid or privileged account type requested. Registration restricted to public onboarding roles.',
      });
      return;
    }

    const db = loadDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const userId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const role = accountType as UserRole;
    const resolvedCity = typeof city === 'string' && city.trim() ? city.trim() : DEFAULT_LAUNCH_CITY;
    const resolvedState = typeof state === 'string' && state.trim() ? state.trim() : DEFAULT_LAUNCH_STATE;

    const newUser = {
      id: userId,
      email: normalizedEmail,
      fullName: fullName.trim(),
      phone: phone.trim(),
      city: resolvedCity,
      state: resolvedState,
      country: typeof country === 'string' && country.trim() ? country.trim() : 'Nigeria',
      organisationName:
        typeof organisationName === 'string' && organisationName.trim()
          ? organisationName.trim()
          : undefined,
      thrillzUserId:
        typeof thrillzUserId === 'string' && thrillzUserId.trim() ? thrillzUserId.trim() : undefined,
      roles: [role],
      status: 'active' as const,
      passwordHash: hashPassword(password),
      createdAt: now,
    };

    db.users.push(newUser);

    if (role === 'registered_talent' || role === 'independent_creative') {
      const repStatus: TalentRepresentationStatus =
        role === 'independent_creative' ? 'independent' : 'registered';
      const baseSlug = slugify(newUser.fullName) || userId;
      const slug = db.talents.some((t) => t.slug === baseSlug)
        ? `${baseSlug}-${userId.slice(-4)}`
        : baseSlug;

      db.talents.unshift({
        id: `tal-${crypto.randomUUID().slice(0, 8)}`,
        slug,
        userId,
        displayName: newUser.fullName,
        category:
          typeof talentCategory === 'string' && talentCategory.trim()
            ? talentCategory.trim()
            : 'Creative Professional',
        representationStatus: repStatus,
        verified: false,
        city: newUser.city,
        state: newUser.state,
        country: newUser.country,
        bio: 'Profile registered. Complete portfolio highlights and submit for studio verification.',
        skills: [],
        experienceYears: 1,
        availabilityStatus: 'available',
        portfolioHighlights: [],
        socialLinks: [],
        featured: false,
        email: newUser.email,
        phone: newUser.phone,
        currency: 'NGN',
        agreementSigned: false,
      });
    }

    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      title: 'Welcome to THRiLLZ Creative Studio',
      body:
        role === 'registered_talent'
          ? 'Your talent profile is registered. Complete your portfolio for administrative verification.'
          : 'Your studio workspace is ready.',
      category: 'system',
      read: false,
      link: '/dashboard',
      createdAt: now,
    });

    appendAuditLog(
      db,
      { id: userId, email: normalizedEmail, roles: [role] },
      'USER_REGISTERED',
      'user',
      userId,
      `Self-registered as ${role} (${resolvedCity})`
    );
    saveDb(db);

    setSessionCookie(res, userId);
    res.status(201).json({ user: sanitizeUser(newUser) });
  });

  router.post('/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // PRIVATE OPERATIONS PLATFORM (/api/dashboard/*)
  // --------------------------------------------------------------------------
  router.get('/dashboard/summary', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const db = loadDb();
    const isStaff = canAccessAdminConsole(user.roles);

    const myEnquiries = isStaff
      ? db.enquiries
      : db.enquiries.filter(
          (e) => e.submittedByUserId === user.id || e.email.toLowerCase() === user.email.toLowerCase()
        );

    const myTalentProfile = db.talents.find((t) => t.userId === user.id) || null;
    const myProjects = db.projects
      .filter((p) => {
        if (isStaff) return true;
        if (p.clientUserId === user.id) return true;
        if (p.assignedCrewIds.includes(user.id)) return true;
        if (myTalentProfile && p.assignedTalentIds.includes(myTalentProfile.id)) return true;
        return false;
      })
      .map((p) => {
        const canViewBudget =
          isStaff || p.clientUserId === user.id || hasPermission(user.roles, 'admin:finance');
        return canViewBudget ? p : { ...p, budgetMinor: 0 };
      });

    const myRentals = isStaff
      ? db.rentals
      : db.rentals.filter(
          (r) =>
            r.requesterUserId === user.id ||
            r.requesterEmail.toLowerCase() === user.email.toLowerCase() ||
            db.equipment.some((e) => e.id === r.equipmentId && e.ownerUserId === user.id)
        );

    const myEquipment = db.equipment.filter((e) => e.ownerUserId === user.id);
    const myApplications = db.applications.filter((a) => a.userId === user.id);
    const myNotifications = db.notifications.filter((n) => n.userId === user.id);

    res.json({
      user,
      enquiries: myEnquiries,
      projects: myProjects,
      talentProfile: myTalentProfile,
      equipment: myEquipment,
      rentals: myRentals,
      opportunities: db.opportunities.filter((o) => o.status !== 'closed'),
      applications: myApplications,
      notifications: myNotifications,
      serviceLocations: db.serviceLocations.filter((l) => l.active),
    });
  });

  router.patch('/dashboard/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const { fullName, phone, city, state, country, organisationName, thrillzUserId, bio, skills, availabilityStatus } =
      req.body ?? {};
    const db = loadDb();
    const stored = db.users.find((u) => u.id === user.id);
    if (!stored) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      stored.fullName = fullName.trim();
    }
    if (typeof phone === 'string' && isValidNigerianOrIntlPhone(phone)) {
      stored.phone = phone.trim();
    }
    if (typeof city === 'string' && city.trim()) stored.city = city.trim();
    if (typeof state === 'string' && state.trim()) stored.state = state.trim();
    if (typeof country === 'string' && country.trim()) stored.country = country.trim();
    if (typeof organisationName === 'string') {
      stored.organisationName = organisationName.trim() || undefined;
    }
    if (typeof thrillzUserId === 'string') {
      stored.thrillzUserId = thrillzUserId.trim() || undefined;
    }

    const talent = db.talents.find((t) => t.userId === user.id);
    if (talent) {
      talent.displayName = stored.fullName;
      talent.city = stored.city;
      talent.state = stored.state;
      talent.country = stored.country;
      talent.phone = stored.phone;
      if (typeof bio === 'string') talent.bio = bio.trim();
      if (Array.isArray(skills)) {
        talent.skills = skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
      }
      if (
        typeof availabilityStatus === 'string' &&
        ['available', 'booked', 'on_location', 'unavailable'].includes(availabilityStatus)
      ) {
        talent.availabilityStatus = availabilityStatus as TalentPrivateRecord['availabilityStatus'];
      }
    }

    appendAuditLog(
      db,
      { id: user.id, email: user.email, roles: user.roles },
      'PROFILE_UPDATED',
      'profile',
      user.id,
      `Updated profile settings for ${stored.fullName}`
    );
    saveDb(db);
    res.json({ user: sanitizeUser(stored), talentProfile: talent || null });
  });

  router.post('/dashboard/opportunities/:id/apply', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    if (!hasPermission(user.roles, 'talent:apply') && !hasPermission(user.roles, 'crew:assignments')) {
      res.status(403).json({ error: 'Only talent or crew profiles may apply for opportunities.' });
      return;
    }

    const db = loadDb();
    const opp = db.opportunities.find((o) => o.id === req.params.id && o.status === 'open');
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found or closed.' });
      return;
    }

    if (db.applications.some((a) => a.opportunityId === opp.id && a.userId === user.id)) {
      res.status(409).json({ error: 'You have already applied to this opportunity.' });
      return;
    }

    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    const app = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      opportunityId: opp.id,
      userId: user.id,
      applicantName: user.fullName,
      applicantRole: user.roles[0],
      note: note || 'Interested and available for listed dates.',
      status: 'submitted' as const,
      createdAt: new Date().toISOString(),
    };
    db.applications.unshift(app);
    opp.applicationCount += 1;
    appendAuditLog(
      db,
      { id: user.id, email: user.email, roles: user.roles },
      'OPPORTUNITY_APPLIED',
      'opportunity',
      opp.id,
      `${user.fullName} applied for ${opp.reference}`
    );
    saveDb(db);
    res.status(201).json({ application: app });
  });

  router.post(
    '/dashboard/deliverables/:projectId/:deliverableId/approve',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const db = loadDb();
      const project = db.projects.find((p) => p.id === req.params.projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      const isAuthorized =
        project.clientUserId === user.id || hasPermission(user.roles, 'admin:projects');
      if (!isAuthorized) {
        res.status(403).json({ error: 'Not authorized to approve deliverables on this project.' });
        return;
      }
      const deliverable = project.deliverables.find((d) => d.id === req.params.deliverableId);
      if (!deliverable) {
        res.status(404).json({ error: 'Deliverable not found.' });
        return;
      }
      deliverable.status = 'approved';
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'DELIVERABLE_APPROVED',
        'project',
        project.id,
        `Approved deliverable "${deliverable.title}" on ${project.reference}`
      );
      saveDb(db);
      res.json({ project });
    }
  );

  router.post(
    '/dashboard/vendor/equipment',
    requirePermission('vendor:equipment'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { name, category, dailyRateNgn, securityDepositNgn, locationCity, description, specs } =
        req.body ?? {};
      if (typeof name !== 'string' || name.trim().length < 3) {
        res.status(400).json({ error: 'Equipment name is required.' });
        return;
      }
      const dailyRateMinor = Math.max(1000, Math.round(Number(dailyRateNgn || 0) * 100));
      const securityDepositMinor = Math.max(0, Math.round(Number(securityDepositNgn || 0) * 100));
      const db = loadDb();
      const baseSlug = slugify(name);
      const slug = db.equipment.some((e) => e.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString().slice(-4)}`
        : baseSlug;

      const resolvedCity =
        typeof locationCity === 'string' && locationCity.trim()
          ? locationCity.trim()
          : user.city || DEFAULT_LAUNCH_CITY;

      const newEq = {
        id: `eq-${crypto.randomUUID().slice(0, 8)}`,
        slug,
        name: name.trim(),
        category: category || 'Cameras',
        ownershipType: 'partner_vendor' as const,
        ownerName: user.organisationName || user.fullName,
        ownerUserId: user.id,
        approvalStatus: 'pending' as ApprovalStatus,
        condition: 'mint' as const,
        dailyRateMinor,
        securityDepositMinor,
        currency: 'NGN' as CurrencyCode,
        locationCity: resolvedCity,
        specs: Array.isArray(specs)
          ? specs.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : ['Bench tested partner inventory'],
        description: typeof description === 'string' ? description.trim() : '',
        imageUrl: '/src/assets/images/equipment_cinema_rig_1794940930525.jpg',
        maintenanceWindows: [],
        confirmedBookings: [],
      };
      db.equipment.unshift(newEq);
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'VENDOR_EQUIPMENT_SUBMITTED',
        'equipment',
        newEq.id,
        `Submitted ${newEq.name} (${resolvedCity}) for admin approval`
      );
      saveDb(db);
      res.status(201).json({ equipment: newEq });
    }
  );

  router.get('/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const db = loadDb();
    const items = db.notifications.filter((n) => n.userId === user.id);
    res.json({ items });
  });

  router.patch('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const db = loadDb();
    const ntf = db.notifications.find((n) => n.id === req.params.id && n.userId === user.id);
    if (!ntf) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    ntf.read = true;
    saveDb(db);
    res.json({ notification: ntf });
  });

  // --------------------------------------------------------------------------
  // ADMINISTRATION CONSOLE (/api/admin/*)
  // --------------------------------------------------------------------------
  router.get('/admin/overview', requirePermission('admin:console'), (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const db = loadDb();
    const canSeeFinance = hasPermission(user.roles, 'admin:finance');
    const totalPipelineMinor = canSeeFinance
      ? db.projects.reduce((acc, p) => acc + p.budgetMinor, 0)
      : null;

    res.json({
      kpis: {
        totalClients: db.users.filter((u) => u.roles.includes('client')).length,
        activeProjects: db.projects.filter(
          (p) => !['completed', 'cancelled'].includes(p.status)
        ).length,
        newEnquiries: db.enquiries.filter((e) => e.leadStatus === 'new').length,
        pendingTalents: db.talents.filter((t) => !t.verified).length,
        pendingEquipment: db.equipment.filter((e) => e.approvalStatus === 'pending').length,
        pendingRentals: db.rentals.filter((r) => r.status === 'pending_approval').length,
        publishedPortfolio: db.portfolio.filter((p) => p.published).length,
        totalPipelineMinor,
        thrillzBusinessLeads: db.enquiries.filter((e) => e.isThrillzBusiness).length,
      },
      recentActivity: db.auditLogs.slice(0, 12),
      integrations: getIntegrationStatus(),
      ecosystem: getEcosystemBridgeStatus(),
    });
  });

  router.get('/admin/enquiries', requirePermission('admin:crm'), (req, res) => {
    const db = loadDb();
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const items = city ? db.enquiries.filter((e) => matchesCityFilter(e.city, city)) : db.enquiries;
    res.json({ items });
  });

  router.patch('/admin/enquiries/:id', requirePermission('admin:crm'), (req: AuthenticatedRequest, res) => {
    const user = req.currentUser!;
    const { leadStatus, internalNotes, assignedManagerName } = req.body ?? {};
    const db = loadDb();
    const enq = db.enquiries.find((e) => e.id === req.params.id);
    if (!enq) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    const validStatuses: LeadStatus[] = [
      'new',
      'contacted',
      'qualified',
      'proposal_sent',
      'negotiation',
      'won',
      'lost',
    ];
    if (typeof leadStatus === 'string' && validStatuses.includes(leadStatus as LeadStatus)) {
      enq.leadStatus = leadStatus as LeadStatus;
    }
    if (typeof internalNotes === 'string') enq.internalNotes = internalNotes;
    if (typeof assignedManagerName === 'string') enq.assignedManagerName = assignedManagerName;
    enq.updatedAt = new Date().toISOString();
    appendAuditLog(
      db,
      { id: user.id, email: user.email, roles: user.roles },
      'ENQUIRY_UPDATED',
      'enquiry',
      enq.id,
      `Updated ${enq.reference} to ${enq.leadStatus}`
    );
    saveDb(db);
    res.json({ enquiry: enq });
  });

  router.get('/admin/talents', requirePermission('admin:talents'), (req, res) => {
    const db = loadDb();
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const items = city ? db.talents.filter((t) => matchesCityFilter(t.city, city)) : db.talents;
    res.json({ items });
  });

  router.patch(
    '/admin/talents/:id/status',
    requirePermission('admin:talents'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { representationStatus, verified, featured, screeningNotes } = req.body ?? {};
      const db = loadDb();
      const talent = db.talents.find((t) => t.id === req.params.id);
      if (!talent) {
        res.status(404).json({ error: 'Talent record not found.' });
        return;
      }

      if (
        typeof representationStatus === 'string' &&
        representationStatus !== talent.representationStatus
      ) {
        const nextStatus = representationStatus as TalentRepresentationStatus;
        if (!canTransitionTalentStatus(talent.representationStatus, nextStatus, user.roles)) {
          res.status(400).json({
            error: `Invalid representation transition from ${talent.representationStatus} to ${nextStatus}. Talents must be verified before official representation.`,
          });
          return;
        }
        talent.representationStatus = nextStatus;
        if (nextStatus === 'verified' || nextStatus === 'represented') {
          talent.verified = true;
        }
        if (nextStatus === 'represented') {
          talent.agreementSigned = true;
          const u = db.users.find((usr) => usr.id === talent.userId);
          if (u && !u.roles.includes('represented_talent')) {
            u.roles = ['represented_talent'];
          }
        }
      }

      if (typeof verified === 'boolean') talent.verified = verified;
      if (typeof featured === 'boolean') talent.featured = featured;
      if (typeof screeningNotes === 'string') talent.screeningNotes = screeningNotes;

      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'TALENT_STATUS_UPDATED',
        'talent',
        talent.id,
        `Updated ${talent.displayName}: verified=${talent.verified}, status=${talent.representationStatus}`
      );
      saveDb(db);
      res.json({ talent });
    }
  );

  router.get('/admin/equipment', requirePermission('admin:equipment'), (req, res) => {
    const db = loadDb();
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const items = city
      ? db.equipment.filter((e) => matchesCityFilter(e.locationCity, city))
      : db.equipment;
    res.json({ items });
  });

  router.patch(
    '/admin/equipment/:id/approval',
    requirePermission('admin:equipment'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { approvalStatus } = req.body ?? {};
      if (!['pending', 'approved', 'rejected'].includes(approvalStatus)) {
        res.status(400).json({ error: 'Invalid approval status.' });
        return;
      }
      const db = loadDb();
      const eq = db.equipment.find((e) => e.id === req.params.id);
      if (!eq) {
        res.status(404).json({ error: 'Equipment item not found.' });
        return;
      }
      eq.approvalStatus = approvalStatus;
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'EQUIPMENT_APPROVAL_UPDATED',
        'equipment',
        eq.id,
        `${eq.name} marked ${approvalStatus}`
      );
      saveDb(db);
      res.json({ equipment: eq });
    }
  );

  router.get('/admin/rentals', requirePermission('admin:rentals'), (req, res) => {
    const db = loadDb();
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const items = city
      ? db.rentals.filter((r) => {
          const eq = db.equipment.find((e) => e.id === r.equipmentId);
          return matchesCityFilter(r.locationCity || eq?.locationCity, city);
        })
      : db.rentals;
    res.json({ items });
  });

  router.patch(
    '/admin/rentals/:id/status',
    requirePermission('admin:rentals'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { status } = req.body ?? {};
      const db = loadDb();
      const rental = db.rentals.find((r) => r.id === req.params.id);
      if (!rental) {
        res.status(404).json({ error: 'Rental request not found.' });
        return;
      }
      if (!canTransitionRentalStatus(rental.status, status as RentalStatus, user.roles)) {
        res.status(400).json({
          error: `Cannot transition rental ${rental.reference} from ${rental.status} to ${status}.`,
        });
        return;
      }

      const eq = db.equipment.find((e) => e.id === rental.equipmentId);
      if (status === 'confirmed' && eq) {
        const conflict = eq.confirmedBookings.find((b) =>
          hasDateRangeOverlap(rental.startDate, rental.endDate, b.startDate, b.endDate)
        );
        if (conflict) {
          res.status(409).json({
            error: `Cannot confirm: overlaps with confirmed booking ${conflict.reference}.`,
          });
          return;
        }
        eq.confirmedBookings.push({
          startDate: rental.startDate,
          endDate: rental.endDate,
          reference: rental.reference,
        });
      }

      rental.status = status as RentalStatus;
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'RENTAL_STATUS_UPDATED',
        'rental',
        rental.id,
        `Rental ${rental.reference} transitioned to ${status}`
      );
      saveDb(db);
      res.json({ rental });
    }
  );

  router.get('/admin/projects', requirePermission('admin:projects'), (req, res) => {
    const db = loadDb();
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const items = city ? db.projects.filter((p) => matchesCityFilter(p.city, city)) : db.projects;
    res.json({ items });
  });

  router.patch(
    '/admin/projects/:id',
    requirePermission('admin:projects'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { status } = req.body ?? {};
      const db = loadDb();
      const project = db.projects.find((p) => p.id === req.params.id);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      const validStatuses: ProjectStatus[] = [
        'enquiry',
        'briefing',
        'proposal',
        'approved',
        'pre_production',
        'production',
        'post_production',
        'client_review',
        'completed',
        'on_hold',
        'cancelled',
      ];
      if (typeof status === 'string' && validStatuses.includes(status as ProjectStatus)) {
        project.status = status as ProjectStatus;
      }
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'PROJECT_STATUS_UPDATED',
        'project',
        project.id,
        `${project.reference} status updated to ${project.status}`
      );
      saveDb(db);
      res.json({ project });
    }
  );

  router.get('/admin/portfolio', requirePermission('admin:content'), (_req, res) => {
    const db = loadDb();
    res.json({ items: db.portfolio });
  });

  router.post(
    '/admin/portfolio',
    requirePermission('admin:content'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { title, clientName, category, divisionSlug, year, location, summary, featured, published } =
        req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 3 || typeof summary !== 'string') {
        res.status(400).json({ error: 'Title and summary are required.' });
        return;
      }
      const db = loadDb();
      const baseSlug = slugify(title);
      const slug = db.portfolio.some((p) => p.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString().slice(-4)}`
        : baseSlug;
      const entry: PortfolioProject = {
        id: `pf-${crypto.randomUUID().slice(0, 8)}`,
        slug,
        title: title.trim(),
        clientName: typeof clientName === 'string' && clientName.trim() ? clientName.trim() : 'THRiLLZ Studio',
        category: category || 'Commercials',
        divisionSlug: divisionSlug || 'production',
        year: Number(year) || new Date().getFullYear(),
        location:
          typeof location === 'string' && location.trim()
            ? location.trim()
            : `${DEFAULT_LAUNCH_CITY}, ${DEFAULT_LAUNCH_STATE}`,
        summary: summary.trim(),
        challenge: 'Client creative challenge scoped via Studio CMS.',
        execution: 'Produced through THRiLLZ Creative Studio integrated divisions.',
        outcomeMetrics: ['Published via Studio Portfolio CMS'],
        credits: [{ role: 'Production', name: 'THRiLLZ Creative Studio' }],
        coverImage: '/src/assets/images/portfolio_commercial_film_1794940928981.jpg',
        featured: Boolean(featured),
        published: published !== false,
        createdAt: new Date().toISOString(),
      };
      db.portfolio.unshift(entry);
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'PORTFOLIO_CREATED',
        'portfolio',
        entry.id,
        `Published portfolio entry "${entry.title}"`
      );
      saveDb(db);
      res.status(201).json({ item: entry });
    }
  );

  router.patch(
    '/admin/portfolio/:id',
    requirePermission('admin:content'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { published, featured } = req.body ?? {};
      const db = loadDb();
      const item = db.portfolio.find((p) => p.id === req.params.id);
      if (!item) {
        res.status(404).json({ error: 'Portfolio entry not found.' });
        return;
      }
      if (typeof published === 'boolean') item.published = published;
      if (typeof featured === 'boolean') item.featured = featured;
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'PORTFOLIO_UPDATED',
        'portfolio',
        item.id,
        `Updated "${item.title}" (published=${item.published}, featured=${item.featured})`
      );
      saveDb(db);
      res.json({ item });
    }
  );

  router.get('/admin/opportunities', requirePermission('admin:opportunities'), (_req, res) => {
    const db = loadDb();
    res.json({ items: db.opportunities, applications: db.applications });
  });

  router.post(
    '/admin/opportunities',
    requirePermission('admin:opportunities'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { title, divisionSlug, category, location, shootDates, compensationLabel, description } =
        req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 3 || typeof description !== 'string') {
        res.status(400).json({ error: 'Title and description are required.' });
        return;
      }
      const db = loadDb();
      const opp = {
        id: `opp-${crypto.randomUUID().slice(0, 8)}`,
        reference: `OPP-${new Date().getFullYear()}-${String(db.opportunities.length + 101).padStart(3, '0')}`,
        title: title.trim(),
        divisionSlug: (divisionSlug as DivisionSlug) || 'production',
        category: typeof category === 'string' && category.trim() ? category.trim() : 'Commercial Shoot',
        location:
          typeof location === 'string' && location.trim()
            ? location.trim()
            : `${DEFAULT_LAUNCH_CITY}, ${DEFAULT_LAUNCH_STATE}`,
        shootDates: typeof shootDates === 'string' ? shootDates.trim() : 'TBD',
        compensationLabel:
          typeof compensationLabel === 'string' && compensationLabel.trim()
            ? compensationLabel.trim()
            : 'Competitive Studio Rate',
        description: description.trim(),
        requirements: ['Portfolio or credits required'],
        status: 'open' as const,
        applicationCount: 0,
        createdAt: new Date().toISOString(),
      };
      db.opportunities.unshift(opp);
      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'OPPORTUNITY_PUBLISHED',
        'opportunity',
        opp.id,
        `Published ${opp.reference}: ${opp.title}`
      );
      saveDb(db);
      res.status(201).json({ opportunity: opp });
    }
  );

  router.get('/admin/users', requirePermission('admin:users'), (_req, res) => {
    const db = loadDb();
    res.json({ items: db.users.map(sanitizeUser) });
  });

  router.patch('/admin/users/:id/roles', requirePermission('admin:users'), (req: AuthenticatedRequest, res) => {
    const actor = req.currentUser!;
    const { roles } = req.body ?? {};
    if (!Array.isArray(roles) || roles.length === 0) {
      res.status(400).json({ error: 'At least one valid role is required.' });
      return;
    }
    const db = loadDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.roles = roles as UserRole[];
    appendAuditLog(
      db,
      { id: actor.id, email: actor.email, roles: actor.roles },
      'USER_ROLES_UPDATED',
      'user',
      target.id,
      `Assigned roles [${target.roles.join(', ')}] to ${target.email}`
    );
    saveDb(db);
    res.json({ user: sanitizeUser(target) });
  });

  router.get('/admin/audit-logs', requirePermission('admin:audit'), (_req, res) => {
    const db = loadDb();
    res.json({ items: db.auditLogs });
  });

  router.get('/admin/settings', requirePermission('admin:console'), (_req, res) => {
    const db = loadDb();
    res.json({
      integrations: getIntegrationStatus(),
      ecosystem: getEcosystemBridgeStatus(),
      serviceLocations: [...db.serviceLocations].sort((a, b) => a.priority - b.priority),
      serviceCoverage: db.serviceCoverage,
    });
  });

  router.post(
    '/admin/settings/locations',
    requirePermission('admin:settings'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { city, state, country, regionLabel, tier } = req.body ?? {};
      if (typeof city !== 'string' || city.trim().length < 2 || typeof country !== 'string') {
        res.status(400).json({ error: 'City and country are required.' });
        return;
      }
      const db = loadDb();
      const trimmedCity = city.trim();
      const allowedTiers: LaunchCityTier[] = [
        'primary_launch',
        'simultaneous_launch',
        'supported_expansion',
        'external_expansion',
      ];
      const safeTier: LaunchCityTier = allowedTiers.includes(tier) ? tier : 'external_expansion';

      const loc = {
        id: `loc-${crypto.randomUUID().slice(0, 8)}`,
        city: trimmedCity,
        state: typeof state === 'string' && state.trim() ? state.trim() : DEFAULT_LAUNCH_STATE,
        country: country.trim(),
        regionLabel:
          typeof regionLabel === 'string' && regionLabel.trim()
            ? regionLabel.trim()
            : 'Configured Expansion Hub',
        priority: resolveLaunchCityPriority(trimmedCity),
        tier: safeTier,
        active: true,
      };
      db.serviceLocations.push(loc);

      // Seed default division coverage rows for the newly added city
      const divisions: DivisionSlug[] = [
        'production',
        'creative-strategy',
        'talent',
        'equipment',
        'experiences',
      ];
      for (const divSlug of divisions) {
        if (
          !db.serviceCoverage.some(
            (c) => c.divisionSlug === divSlug && c.city.toLowerCase() === trimmedCity.toLowerCase()
          )
        ) {
          db.serviceCoverage.push({
            id: `cov-${divSlug}-${slugify(trimmedCity)}`,
            divisionSlug: divSlug,
            city: trimmedCity,
            active: divSlug === 'creative-strategy',
            mode: divSlug === 'talent' || divSlug === 'equipment' ? 'location_derived' : 'on_request',
            notes: `Configurable coverage added for ${trimmedCity}.`,
          });
        }
      }

      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'SERVICE_LOCATION_ADDED',
        'settings',
        loc.id,
        `Added service hub: ${loc.city}, ${loc.state}, ${loc.country}`
      );
      saveDb(db);
      res.status(201).json({ location: loc });
    }
  );

  router.patch(
    '/admin/settings/coverage',
    requirePermission('admin:settings'),
    (req: AuthenticatedRequest, res) => {
      const user = req.currentUser!;
      const { divisionSlug, city, active, notes } = req.body ?? {};
      if (typeof divisionSlug !== 'string' || typeof city !== 'string' || typeof active !== 'boolean') {
        res.status(400).json({ error: 'divisionSlug, city, and boolean active flag are required.' });
        return;
      }
      const db = loadDb();
      let rule = db.serviceCoverage.find(
        (c) => c.divisionSlug === divisionSlug && c.city.toLowerCase() === city.trim().toLowerCase()
      );
      if (!rule) {
        rule = {
          id: `cov-${divisionSlug}-${slugify(city)}`,
          divisionSlug: divisionSlug as DivisionSlug,
          city: city.trim(),
          active,
          mode: active ? 'full_unit' : 'on_request',
          notes: typeof notes === 'string' ? notes.trim() : 'Configured by studio administration.',
        };
        db.serviceCoverage.push(rule);
      } else {
        rule.active = active;
        if (typeof notes === 'string' && notes.trim()) {
          rule.notes = notes.trim();
        }
      }

      appendAuditLog(
        db,
        { id: user.id, email: user.email, roles: user.roles },
        'SERVICE_COVERAGE_UPDATED',
        'settings',
        rule.id,
        `${rule.divisionSlug} in ${rule.city} set active=${rule.active}`
      );
      saveDb(db);
      res.json({ rule });
    }
  );

  return router;
}
