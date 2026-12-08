import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { THRILLZ_ECOSYSTEM_CONFIG } from '../src/config/ecosystem';
import type {
  AuditLogRecord,
  DivisionCityCoverage,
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
  TalentPrivateRecord,
  UserRole,
} from '../src/shared/types';

export interface StoredUser extends PublicUser {
  /**
   * Marks baseline sandbox/demo records so they cannot be hijacked via
   * public self-registration email matching on a shared Supabase Auth project.
   */
  isSeedDemo?: boolean;
}

export interface StudioDatabase {
  schemaVersion?: string;
  users: StoredUser[];
  divisions: ServiceDivision[];
  portfolio: PortfolioProject[];
  talents: TalentPrivateRecord[];
  equipment: EquipmentItem[];
  opportunities: OpportunityRecord[];
  applications: OpportunityApplication[];
  enquiries: EnquiryRecord[];
  projects: ProjectRecord[];
  rentals: RentalRequestRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  serviceLocations: ServiceLocationSetting[];
  serviceCoverage: DivisionCityCoverage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'studio-db.json');

const IMG_HERO = '/src/assets/images/hero_delta_cinema_set_1794942890472.jpg';
const IMG_COMMERCIAL = '/src/assets/images/portfolio_commercial_film_1794940928981.jpg';
const IMG_MUSIC = '/src/assets/images/portfolio_music_video_1794940928823.jpg';
const IMG_ACTIVATION = '/src/assets/images/portfolio_brand_activation_1794940929402.jpg';
const IMG_EQUIPMENT = '/src/assets/images/equipment_cinema_rig_1794940930525.jpg';
const IMG_TALENT_EJIRO = '/src/assets/images/talent_director_ejiro_1795021356073.jpg';
const IMG_TALENT_TEGA = '/src/assets/images/talent_dp_tega_1795021359478.jpg';
const IMG_TALENT_AMARA = '/src/assets/images/talent_actor_amara_1795021357384.jpg';
const IMG_EQUIP_ANAMORPHIC = '/src/assets/images/equip_anamorphic_lenses_1795021357824.jpg';
const IMG_EQUIP_AUDIO = '/src/assets/images/equip_location_audio_1795021360565.jpg';

function buildInitialCoverage(): DivisionCityCoverage[] {
  return THRILLZ_ECOSYSTEM_CONFIG.defaultDivisionCityCoverage.map((item) => ({
    id: `cov-${item.divisionSlug}-${item.city.toLowerCase()}`,
    divisionSlug: item.divisionSlug,
    city: item.city,
    active: item.active,
    mode: item.mode,
    notes: item.notes,
  }));
}

function buildInitialServiceLocations(): ServiceLocationSetting[] {
  return THRILLZ_ECOSYSTEM_CONFIG.geography.launchCities.map((c) => ({
    id: `loc-ng-${c.city.toLowerCase()}`,
    city: c.city,
    state: c.state,
    country: c.country,
    regionLabel: c.regionLabel,
    priority: c.priority,
    tier: c.tier,
    active: true,
  }));
}

function createInitialSeedData(): StudioDatabase {
  const now = new Date().toISOString();

  const users: StoredUser[] = [
    {
      id: 'usr-super-admin',
      email: 'admin@studio.thrillz.org',
      fullName: 'Oghenekevwe Efe',
      phone: '+234 803 000 1001',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      organisationName: 'THRiLLZ Creative Studio',
      thrillzUserId: 'thz-core-admin-01',
      roles: ['super_admin', 'studio_admin'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-pm-01',
      email: 'pm@studio.thrillz.org',
      fullName: 'Chidinma Okafor',
      phone: '+234 803 000 1002',
      city: 'Warri',
      state: 'Delta State',
      country: 'Nigeria',
      organisationName: 'THRiLLZ Creative Studio',
      roles: ['project_manager', 'production_manager'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-client-01',
      email: 'client@verveafrica.example',
      fullName: 'Ufuoma Onome',
      phone: '+234 809 555 2200',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      organisationName: 'Delta Crest Hospitality Group',
      roles: ['client'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-talent-01',
      email: 'zainab.talent@example.com',
      fullName: 'Ejiro Okoh',
      phone: '+234 802 444 3311',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      roles: ['represented_talent'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-talent-02',
      email: 'emeka.talent@example.com',
      fullName: 'Emeka Nwosu',
      phone: '+234 818 777 8899',
      city: 'Abraka',
      state: 'Delta State',
      country: 'Nigeria',
      roles: ['registered_talent'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-crew-01',
      email: 'crew@studio.thrillz.org',
      fullName: 'Tega Ovie',
      phone: '+234 805 333 4422',
      city: 'Warri',
      state: 'Delta State',
      country: 'Nigeria',
      roles: ['crew_member'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
    {
      id: 'usr-vendor-01',
      email: 'vendor@cinerentng.example',
      fullName: 'Ifeanyi Azubuike',
      phone: '+234 806 222 9900',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      organisationName: 'Anioma Cine Optics Ltd',
      roles: ['equipment_vendor'],
      status: 'active',
      isSeedDemo: true,
      createdAt: now,
    },
  ];

  const divisions: ServiceDivision[] = [
    {
      id: 'div-01',
      number: '01',
      slug: 'production',
      title: 'Production & Entertainment',
      shortTitle: 'Production',
      summary:
        'End-to-end commercial films, music videos, documentaries, branded entertainment, and original IP across Asaba, Warri, and Delta State.',
      philosophy:
        'Every frame is engineered from treatment through colour grade under one unified THRiLLZ production roof.',
      services: [
        'Film production',
        'Commercial production',
        'Brand films',
        'Music videos',
        'Documentary production',
        'Photography production',
        'Corporate video production',
        'Event filming',
        'Live production',
        'Original content development',
        'Entertainment & IP production',
      ],
      capabilities: [
        'Full pre-production, casting, location scouting & permits across Asaba, Warri & regional corridors',
        'Cinema camera packages, grip, lighting and multi-cam live broadcast engineering',
        'Offline/online edit suites, colour grading, Dolby mix & broadcast commercial mastering',
      ],
      deliverables: [
        'Master 4K/6K cinema & broadcast commercial masters',
        'Social & vertical cutdowns for THRiLLZ digital campaigns',
        'Call sheets, shot lists & production wrap books',
      ],
      heroImage: IMG_HERO,
    },
    {
      id: 'div-02',
      number: '02',
      slug: 'creative-strategy',
      title: 'Creative Media & Strategy',
      shortTitle: 'Strategy',
      summary:
        'Brand architecture, creative direction, integrated campaign ecosystems, and culturally fluent storytelling engineered for Delta State and national brands.',
      philosophy:
        'Strategy without production craft stays on slides; we build campaign systems designed to be filmed, staged, and experienced.',
      services: [
        'Brand strategy',
        'Creative direction',
        'Campaign development',
        'Creative consulting',
        'Social media strategy',
        'Content strategy',
        'Media planning',
        'Digital campaigns',
        'Brand storytelling',
        'Creative communications',
      ],
      capabilities: [
        'Regional consumer insight research across Delta State commerce, campus & hospitality corridors',
        'Multi-channel campaign architecture & media rollout calendars integrated with THRiLLZ discovery',
        'Executive creative direction & visual identity supervision on set',
      ],
      deliverables: [
        'Creative strategy playbooks & campaign decks',
        'Media rollout & channel distribution matrices',
        'Campaign KPI tracking & post-campaign impact dossiers',
      ],
      heroImage: IMG_COMMERCIAL,
    },
    {
      id: 'div-03',
      number: '03',
      slug: 'talent',
      title: 'Talent Management & Representation',
      shortTitle: 'Talent',
      summary:
        'Structured discovery, screening, representation, and commercial booking management for directors, artistes, actors, models, and creators across Delta State.',
      philosophy:
        'We distinguish clearly between registered creatives, studio-verified professionals, and officially represented roster talent.',
      services: [
        'Artistes and musicians',
        'Actors and performers',
        'Models',
        'Influencers and content creators',
        'Photographers & videographers',
        'Directors',
        'Designers & writers',
        'Presenters and hosts',
      ],
      capabilities: [
        'Rigorous administrative vetting before verification or representation agreement',
        'End-to-end contract negotiation, usage rights & commission governance',
        'Direct casting pipeline into THRiLLZ commercials, Nollywood corridor films & brand activations',
      ],
      deliverables: [
        'Location-verified talent shortlists & casting reels',
        'Representation contracts & release forms',
        'Transparent booking schedules & fee settlements',
      ],
      heroImage: IMG_MUSIC,
    },
    {
      id: 'div-04',
      number: '04',
      slug: 'equipment',
      title: 'Equipment & Production Resources',
      shortTitle: 'Equipment',
      summary:
        'Studio-owned and vetted partner cinema cameras, prime optics, lighting, audio, grip, and stage infrastructure stationed in Asaba and Warri.',
      philosophy:
        'Reliable technical readiness keeps shoots on schedule. Every kit is verified by location, condition-logged, and protected against double booking.',
      services: [
        'Cinema Cameras',
        'Anamorphic & Spherical Lenses',
        'LED & Tungsten Lighting',
        'Location Audio & Comms',
        'Video Village & Wireless Monitoring',
        'Grip, Dollies & Motion Control',
        'Production Accessories',
        'Mobile & Studio Resources',
      ],
      capabilities: [
        'Conflict-checked availability engine against confirmed rentals & maintenance windows',
        'Location-accurate inventory tracking across Asaba, Warri & dispatchable expansion corridors',
        'Approved partner vendor network scaling technical capacity cleanly across Delta State',
      ],
      deliverables: [
        'Prepped, bench-tested cinema packages',
        'Digital handover & return condition logs',
        'Itemised NGN/multi-currency rental quotations',
      ],
      heroImage: IMG_EQUIPMENT,
    },
    {
      id: 'div-05',
      number: '05',
      slug: 'experiences',
      title: 'Experiences & Creative Activations',
      shortTitle: 'Experiences',
      summary:
        'Physical brand activations, lifestyle events, campus pop-ups, cultural festivals, and immersive installations built in partnership with THRiLLZ UNIVERSE.',
      philosophy:
        'Every Thrill Needs a Deal — we turn brand narratives into live cultural experiences, installations, and movements across Asaba, Warri, Abraka, and Ughelli.',
      services: [
        'Brand activations',
        'Experiential marketing',
        'Event conceptualisation',
        'Event production',
        'Entertainment programming',
        'Pop-up experiences',
        'Cultural experiences',
        'Lifestyle experiences',
        'Immersive installations',
      ],
      capabilities: [
        'Spatial fabrication, stage rigging, lighting design & audiovisual engineering',
        'Venue sourcing, local permit coordination, crowd flow & technical crew management',
        'Integrated live capture paired with TRAIL experience footprints & verified memory archives',
      ],
      deliverables: [
        '3D spatial concepts & fabrication schematics',
        'Run-of-show, venue logistics & safety plans',
        'Post-event impact & live media capture package',
      ],
      heroImage: IMG_ACTIVATION,
    },
  ];

  const portfolio: PortfolioProject[] = [
    {
      id: 'pf-01',
      slug: 'niger-bridge-horizon-asaba-tvc',
      title: 'Horizon Over the Niger: Asaba Flagship Commercial',
      clientName: 'Delta Crest Hospitality Group',
      category: 'Commercials',
      divisionSlug: 'production',
      year: 2026,
      location: 'Asaba, Delta State',
      summary:
        'A 90-second anamorphic launch film captured along the Asaba waterfront corridor and civic skyline with full gimbal tracking.',
      challenge:
        'Execute dusk-to-night exterior cinematography across high-traffic approaches while coordinating a 24-person local crew.',
      execution:
        'Deployed our ARRI Alexa Mini LF unit out of Asaba with wireless Teradek monitoring for real-time hospitality executive review.',
      outcomeMetrics: [
        '1.9M organic & regional broadcast views in 21 days',
        'Zero safety incidents across 3 night shoot calls',
        'Delivered in 4K theatrical, TVC & vertical THRiLLZ cutdowns',
      ],
      credits: [
        { role: 'Director', name: 'Ejiro Okoh' },
        { role: 'Director of Photography', name: 'Tega Ovie' },
        { role: 'Executive Producer', name: 'THRiLLZ Creative Studio' },
      ],
      coverImage: IMG_COMMERCIAL,
      featured: true,
      published: true,
      createdAt: now,
    },
    {
      id: 'pf-02',
      slug: 'warri-sound-monolith-sessions',
      title: 'Monolith Sessions: Warri Harbour Resonance',
      clientName: 'South-South Sound Collective',
      category: 'Video Projects',
      divisionSlug: 'production',
      year: 2026,
      location: 'Warri, Delta State',
      summary:
        'Live performance film pairing contemporary Niger Delta instrumentation with brutalist architectural staging and bold orange-amber lighting.',
      challenge:
        'Capture live multi-track acoustics in an industrial warehouse space without sacrificing stark cinema lighting contrast.',
      execution:
        'Rigged 12 diffused high-output RGBWW fixtures alongside dual-camera Steadicam choreography operated by our Warri production crew.',
      outcomeMetrics: [
        'Featured across 5 African music editorial channels',
        '940K YouTube streams within 14 days of release',
      ],
      credits: [
        { role: 'Creative Director', name: 'Ejiro Okoh' },
        { role: 'Sound Engineer', name: 'Kelechi Eze' },
      ],
      coverImage: IMG_MUSIC,
      featured: true,
      published: true,
      createdAt: now,
    },
    {
      id: 'pf-03',
      slug: 'thrillz-trail-abraka-river-pavilion',
      title: 'THRiLLZ TRAIL: Abraka Riverfront Experience',
      clientName: 'THRiLLZ UNIVERSE Partners',
      category: 'Brand Activations',
      divisionSlug: 'experiences',
      year: 2026,
      location: 'Abraka, Delta State',
      summary:
        'A two-day curated hospitality, lifestyle, and kinetic light installation linking local venues, campus creators, and live acoustic performances.',
      challenge:
        'Deploy weather-resilient stage lighting, spatial sound, and a live portrait capture studio in a riverfront corridor.',
      execution:
        'Engineered modular weather-sealed truss lighting paired with TRAIL verified experience footprints, guest check-ins, and personal memory archives.',
      outcomeMetrics: [
        '2,800+ verified attendees across two nights',
        '86 creator & hospitality partner features',
      ],
      credits: [
        { role: 'Experiential Producer', name: 'Chidinma Okafor' },
        { role: 'Talent Curation', name: 'THRiLLZ Talent Division' },
      ],
      coverImage: IMG_ACTIVATION,
      featured: true,
      published: true,
      createdAt: now,
    },
    {
      id: 'pf-04',
      slug: 'echoes-of-the-creeks-warri-ughelli',
      title: 'Echoes of the Creeks: Warri & Ughelli Enterprise',
      clientName: 'Niger Delta Enterprise Initiative',
      category: 'Documentaries',
      divisionSlug: 'production',
      year: 2025,
      location: 'Warri & Ughelli, Delta State',
      summary:
        'A 28-minute documentary chronicling coastal boatbuilders, aquaculture founders, and resilient local supply chains across Delta State.',
      challenge:
        'Operate a lean amphibious camera unit across riverine communities while maintaining cinema-grade audio and colour fidelity.',
      execution:
        'Equipped a 5-person documentary unit with weather-sealed cinema rigs, field sound mixers, and community liaison producers.',
      outcomeMetrics: [
        'Official selection at 3 African documentary festivals',
        'Screened across 12 regional enterprise summits',
      ],
      credits: [
        { role: 'Director', name: 'Ngozi Umeh' },
        { role: 'Field Producer', name: 'THRiLLZ Documentary Unit' },
      ],
      coverImage: IMG_HERO,
      featured: false,
      published: true,
      createdAt: now,
    },
    {
      id: 'pf-05',
      slug: 'delta-commerce-rebrand-campaign',
      title: 'Delta Commerce & Hospitality Launch System',
      clientName: 'Verve & Merchant Partners',
      category: 'Campaigns',
      divisionSlug: 'creative-strategy',
      year: 2026,
      location: 'Asaba · Warri · Ughelli',
      summary:
        'Integrated brand strategy, OOH campaign design, and multi-format social storytelling connecting Delta State merchants to digital discovery.',
      challenge:
        'Unify local business trust with modern visual polish for hospitality, retail, and lifestyle venues launching on THRiLLZ.',
      execution:
        'Produced strategic playbooks, 3 commercial hero spots, and 18 creator-led neighbourhood spotlights.',
      outcomeMetrics: [
        '+58% qualified THRiLLZ partner venue enquiries in Q1',
        'Deployed across Asaba & Warri commercial corridors',
      ],
      credits: [
        { role: 'Lead Strategist', name: 'Oghenekevwe Efe' },
        { role: 'Creative Direction', name: 'THRiLLZ Strategy Lab' },
      ],
      coverImage: IMG_COMMERCIAL,
      featured: false,
      published: true,
      createdAt: now,
    },
    {
      id: 'pf-06',
      slug: 'asaba-cinema-prep-bay-showcase',
      title: 'Asaba Cinema Prep & Optical Inventory Pipeline',
      clientName: 'THRiLLZ Technical Infrastructure',
      category: 'Original Productions',
      divisionSlug: 'equipment',
      year: 2026,
      location: 'Asaba, Delta State',
      summary:
        'Pre-shoot camera build verification, optical collimation checks, and serialized kit manifests supporting Nollywood and commercial crews in Asaba.',
      challenge:
        'Eliminate shoot delays caused by unverified third-party gear handovers across Delta State sets.',
      execution:
        'Standardised pre-shoot bench checks, battery telemetry inspection, and conflict-checked booking reservations.',
      outcomeMetrics: [
        '99.4% on-set technical uptime across 48 Delta shoot days',
        'Same-day kit dispatch between Asaba and Warri hubs',
      ],
      credits: [{ role: 'Head of Technical Ops', name: 'Ifeanyi Azubuike' }],
      coverImage: IMG_EQUIPMENT,
      featured: false,
      published: true,
      createdAt: now,
    },
  ];

  const talents: TalentPrivateRecord[] = [
    {
      id: 'tal-01',
      slug: 'ejiro-okoh',
      userId: 'usr-talent-01',
      displayName: 'Ejiro Okoh',
      category: 'Director & Creative Director',
      representationStatus: 'represented',
      verified: true,
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      bio: 'Commercial and music-film director anchored in Asaba, known for architectural framing, expressive lighting, and contemporary Delta visual storytelling.',
      skills: ['Commercial Directing', 'Treatment Writing', 'Creative Direction', 'Casting'],
      experienceYears: 8,
      availabilityStatus: 'available',
      portfolioHighlights: [
        { title: 'Horizon Over the Niger', format: 'Commercial 90s', year: 2026 },
        { title: 'Monolith Sessions Warri', format: 'Music Film', year: 2026 },
      ],
      socialLinks: [
        { platform: 'Instagram', handle: '@ejirookoh.film' },
        { platform: 'Vimeo', handle: 'vimeo.com/ejirookoh' },
      ],
      portraitUrl: IMG_TALENT_EJIRO,
      thrillzPartnerId: 'thz-creator-101',
      featured: true,
      email: 'zainab.talent@example.com',
      phone: '+234 802 444 3311',
      dayRateMinor: 450_000_00,
      currency: 'NGN',
      agreementSigned: true,
      screeningNotes: 'Exclusive commercial representation agreement signed Jan 2026.',
    },
    {
      id: 'tal-02',
      slug: 'tega-ovie',
      userId: 'usr-crew-01',
      displayName: 'Tega Ovie',
      category: 'Cinematographer / Director',
      representationStatus: 'represented',
      verified: true,
      city: 'Warri',
      state: 'Delta State',
      country: 'Nigeria',
      bio: 'Director of Photography based in Warri specialising in large-format digital cinema, night exteriors, and live waterfront production.',
      skills: ['ARRI Alexa Mini LF', 'Anamorphic Lighting', 'Steadicam Ops', 'Color Pipeline'],
      experienceYears: 10,
      availabilityStatus: 'booked',
      portfolioHighlights: [
        { title: 'Horizon Over the Niger', format: 'Commercial TVC', year: 2026 },
      ],
      socialLinks: [{ platform: 'Instagram', handle: '@tega.optics' }],
      portraitUrl: IMG_TALENT_TEGA,
      featured: true,
      email: 'crew@studio.thrillz.org',
      phone: '+234 805 333 4422',
      dayRateMinor: 500_000_00,
      currency: 'NGN',
      agreementSigned: true,
    },
    {
      id: 'tal-03',
      slug: 'amara-chukwu',
      userId: 'usr-tal-03',
      displayName: 'Amara Chukwu',
      category: 'Actor & Presenter',
      representationStatus: 'verified',
      verified: true,
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      bio: 'Screen actor, live event host, and voice artist active across Asaba film sets and THRiLLZ hospitality activations.',
      skills: ['Screen Acting', 'Live Hosting', 'Voiceover', 'Teleprompter'],
      experienceYears: 6,
      availabilityStatus: 'available',
      portfolioHighlights: [
        { title: 'THRiLLZ TRAIL Abraka Opening', format: 'Live Host', year: 2026 },
      ],
      socialLinks: [{ platform: 'Instagram', handle: '@amarachukwu' }],
      portraitUrl: IMG_TALENT_AMARA,
      featured: true,
      email: 'amara.c@example.com',
      phone: '+234 809 301 7742',
      dayRateMinor: 220_000_00,
      currency: 'NGN',
      agreementSigned: false,
    },
    {
      id: 'tal-04',
      slug: 'efeosa-ighodaro',
      userId: 'usr-tal-04',
      displayName: 'Efeosa Ighodaro',
      category: 'Artiste & Sound Designer',
      representationStatus: 'independent',
      verified: true,
      city: 'Ughelli',
      state: 'Delta State',
      country: 'Nigeria',
      bio: 'Independent composer and sound designer scoring commercial films, cultural documentaries, and live brand showcases across Delta State.',
      skills: ['Original Score', 'Sound Design', 'Live Performance', 'Audio Mastering'],
      experienceYears: 7,
      availabilityStatus: 'available',
      portfolioHighlights: [
        { title: 'Echoes of the Creeks Score', format: 'Documentary Score', year: 2025 },
      ],
      socialLinks: [{ platform: 'Spotify', handle: 'Efeosa Sound' }],
      portraitUrl: IMG_MUSIC,
      featured: false,
      email: 'efeosa.sound@example.com',
      phone: '+234 807 555 0192',
      dayRateMinor: 280_000_00,
      currency: 'NGN',
      agreementSigned: false,
    },
    {
      id: 'tal-05',
      slug: 'emeka-nwosu',
      userId: 'usr-talent-02',
      displayName: 'Emeka Nwosu',
      category: 'Photographer & Retoucher',
      representationStatus: 'registered',
      verified: false,
      city: 'Abraka',
      state: 'Delta State',
      country: 'Nigeria',
      bio: 'Editorial portrait and architecture photographer stationed in Abraka currently awaiting studio portfolio screening.',
      skills: ['Medium Format', 'Tethered Studio', 'Editorial Retouching'],
      experienceYears: 4,
      availabilityStatus: 'available',
      portfolioHighlights: [
        { title: 'Abraka Ethiope Light Series', format: 'Photo Essay', year: 2025 },
      ],
      socialLinks: [{ platform: 'Instagram', handle: '@emekanwosu.raw' }],
      portraitUrl: IMG_COMMERCIAL,
      featured: false,
      email: 'emeka.talent@example.com',
      phone: '+234 818 777 8899',
      dayRateMinor: 160_000_00,
      currency: 'NGN',
      agreementSigned: false,
      screeningNotes: 'New Abraka talent registration pending studio verification review.',
    },
  ];

  const equipment: EquipmentItem[] = [
    {
      id: 'eq-01',
      slug: 'arri-alexa-mini-lf-package',
      name: 'ARRI Alexa Mini LF Production Package',
      category: 'Cameras',
      ownershipType: 'studio_owned',
      ownerName: 'THRiLLZ Studio Vault (Asaba)',
      approvalStatus: 'approved',
      condition: 'mint',
      dailyRateMinor: 420_000_00,
      securityDepositMinor: 500_000_00,
      currency: 'NGN',
      locationCity: 'Asaba',
      specs: [
        '4.5K Large-Format Open Gate Sensor',
        'LPL & PL Mounts Included',
        '4x 1TB Codex Compact Drives + Reader',
        'MVF-2 EVF, Cage & 4x B-Mount Batteries',
      ],
      description:
        'Flagship large-format cinema camera package stationed in Asaba, prepped with Codex media and studio baseplate.',
      imageUrl: IMG_EQUIPMENT,
      maintenanceWindows: [
        { startDate: '2026-12-28', endDate: '2026-12-30', reason: 'Quarterly sensor calibration' },
      ],
      confirmedBookings: [
        { startDate: '2026-12-10', endDate: '2026-12-12', reference: 'RNT-2026-014' },
      ],
    },
    {
      id: 'eq-02',
      slug: 'atlas-orion-anamorphic-set',
      name: 'Atlas Orion 2x Anamorphic Prime Set (32/50/80mm)',
      category: 'Lenses',
      ownershipType: 'partner_vendor',
      ownerName: 'Anioma Cine Optics Ltd',
      ownerUserId: 'usr-vendor-01',
      thrillzVendorId: 'thz-vendor-201',
      approvalStatus: 'approved',
      condition: 'mint',
      dailyRateMinor: 260_000_00,
      securityDepositMinor: 350_000_00,
      currency: 'NGN',
      locationCity: 'Asaba',
      specs: [
        'T2.0 Fast Aperture Across Set',
        'PL Mount · 114mm Front Diameter',
        'Classic Oval Bokeh & Streak Flare',
        'Pelican 1510 Custom Laser-Cut Flight Case',
      ],
      description:
        'Matched 3-lens 2x anamorphic cinema prime set supplied by approved Asaba partner Anioma Cine Optics.',
      imageUrl: IMG_EQUIP_ANAMORPHIC,
      maintenanceWindows: [],
      confirmedBookings: [
        { startDate: '2026-12-15', endDate: '2026-12-17', reference: 'RNT-2026-019' },
      ],
    },
    {
      id: 'eq-03',
      slug: 'aputure-electro-storm-cs15-kit',
      name: 'Aputure Electro Storm CS15 RGBWW Dual Kit',
      category: 'Lighting',
      ownershipType: 'studio_owned',
      ownerName: 'THRiLLZ Studio Vault (Warri)',
      approvalStatus: 'approved',
      condition: 'mint',
      dailyRateMinor: 145_000_00,
      securityDepositMinor: 150_000_00,
      currency: 'NGN',
      locationCity: 'Warri',
      specs: [
        '1500W High-Output RGBWW Point Source',
        'CRMX LumenRadio & Sidus Link Pro',
        'F14 Electronic Fresnel + Motorized Yoke',
        'IP65 Weather-Resistant Head & Ballast',
      ],
      description:
        'High-output colour-tunable cinema fixture pair stationed in Warri for night exteriors and live event activations.',
      imageUrl: IMG_HERO,
      maintenanceWindows: [],
      confirmedBookings: [],
    },
    {
      id: 'eq-04',
      slug: 'sound-devices-833-location-kit',
      name: 'Sound Devices 833 + Schoeps CMIT 5U Location Kit',
      category: 'Audio Equipment',
      ownershipType: 'studio_owned',
      ownerName: 'THRiLLZ Studio Vault (Warri)',
      approvalStatus: 'approved',
      condition: 'good',
      dailyRateMinor: 95_000_00,
      securityDepositMinor: 120_000_00,
      currency: 'NGN',
      locationCity: 'Warri',
      specs: [
        '8-Channel / 12-Track Field Mixer-Recorder',
        '4x Digital Hybrid Wireless Channels',
        'Timecode Tentacle Sync E Dual Pack',
        'Carbon Boom Pole & Wind Blimp',
      ],
      description:
        'Complete dialogue and documentary location sound package stationed in our Warri hub.',
      imageUrl: IMG_EQUIP_AUDIO,
      maintenanceWindows: [],
      confirmedBookings: [],
    },
    {
      id: 'eq-05',
      slug: 'teradek-bolt-6-lt-video-village',
      name: 'Teradek Bolt 6 LT 1500 + SmallHD Cine 18 Monitor',
      category: 'Video Equipment',
      ownershipType: 'partner_vendor',
      ownerName: 'Anioma Cine Optics Ltd',
      ownerUserId: 'usr-vendor-01',
      approvalStatus: 'pending',
      condition: 'mint',
      dailyRateMinor: 110_000_00,
      securityDepositMinor: 150_000_00,
      currency: 'NGN',
      locationCity: 'Asaba',
      specs: [
        '6GHz Zero-Delay Wireless Video (1500 ft)',
        '4K 18-inch 1100-nit Director Monitor',
        '12G-SDI & HDMI Dual Cross-Conversion',
      ],
      description:
        'Pending partner equipment submission in Asaba awaiting Studio Admin technical inspection.',
      imageUrl: IMG_COMMERCIAL,
      maintenanceWindows: [],
      confirmedBookings: [],
    },
  ];

  const opportunities: OpportunityRecord[] = [
    {
      id: 'opp-01',
      reference: 'OPP-2026-041',
      title: 'Lead Vocalist & Screen Performer — Delta Brand Anthem Film',
      divisionSlug: 'production',
      category: 'Commercial Shoot',
      location: 'Asaba, Delta State',
      shootDates: '14–16 Dec 2026',
      compensationLabel: 'NGN 650,000 – 900,000 (Buyout Included)',
      description:
        'Seeking a commanding vocalist and movement performer for a 60-second hospitality launch commercial filming in Asaba.',
      requirements: ['Live vocal presence', 'Full availability 14–16 Dec in Asaba', 'Showreel required'],
      status: 'open',
      applicationCount: 1,
      createdAt: now,
    },
    {
      id: 'opp-02',
      reference: 'OPP-2026-042',
      title: 'Steadicam Operator & 1st AC — Warri Night Unit',
      divisionSlug: 'production',
      category: 'Production Crew Requirement',
      location: 'Warri, Delta State',
      shootDates: '19–20 Dec 2026',
      compensationLabel: 'NGN 320,000 / day',
      description:
        'Experienced Steadicam operator with Alexa Mini LF build familiarity for overnight commercial exterior sequence in Warri.',
      requirements: ['Minimum 3 years commercial Steadicam credits', 'Own vest & sled preferred'],
      status: 'open',
      applicationCount: 0,
      createdAt: now,
    },
    {
      id: 'opp-03',
      reference: 'OPP-2026-043',
      title: 'Experiential Producer & Staging Lead — THRiLLZ Pop-Up Series',
      divisionSlug: 'experiences',
      category: 'Brand Activation',
      location: 'Abraka, Delta State',
      shootDates: 'Jan 2027',
      compensationLabel: 'NGN 1,100,000 Project Fee',
      description:
        'Collaborate with THRiLLZ Experiences on an interactive riverfront and campus pop-up showcase in Abraka.',
      requirements: ['Scenic & spatial staging supervision', 'Local Delta vendor coordination'],
      status: 'open',
      applicationCount: 0,
      createdAt: now,
    },
  ];

  const enquiries: EnquiryRecord[] = [
    {
      id: 'enq-01',
      reference: 'ENQ-2026-088',
      fullName: 'Ufuoma Onome',
      email: 'client@verveafrica.example',
      phone: '+234 809 555 2200',
      organisationName: 'Delta Crest Hospitality Group',
      isThrillzBusiness: true,
      thrillzBusinessId: 'thz-biz-042',
      thrillzBusinessName: 'Delta Crest Resorts (THRiLLZ Partner)',
      divisionSlug: 'production',
      serviceInterest: 'Commercial production',
      city: 'Asaba',
      state: 'Delta State',
      country: 'Nigeria',
      budgetRange: 'NGN 15M – 28M',
      currency: 'NGN',
      targetDate: '2026-12-18',
      briefSummary:
        'Flagship resort launch film in Asaba + 6 vertical social cutdowns and photography campaign for THRiLLZ discovery.',
      leadStatus: 'proposal_sent',
      assignedManagerName: 'Chidinma Okafor',
      internalNotes: 'THRiLLZ UNIVERSE business referral; treatment approved for Asaba & Warri rollout.',
      submittedByUserId: 'usr-client-01',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'enq-02',
      reference: 'ENQ-2026-089',
      fullName: 'Osaze Igbinedion',
      email: 'o.igbinedion@warriharbour.example',
      phone: '+234 803 882 1140',
      organisationName: 'Warri Waterfront Bistro',
      isThrillzBusiness: true,
      thrillzBusinessId: 'thz-biz-077',
      thrillzBusinessName: 'Warri Waterfront Bistro',
      divisionSlug: 'experiences',
      serviceInterest: 'Brand activations',
      city: 'Warri',
      state: 'Delta State',
      country: 'Nigeria',
      budgetRange: 'NGN 8M – 14M',
      currency: 'NGN',
      targetDate: '2027-01-22',
      briefSummary:
        'Weekend acoustic lifestyle activation and promotional photography package along the Warri waterfront.',
      leadStatus: 'new',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const projects: ProjectRecord[] = [
    {
      id: 'prj-01',
      reference: 'TCS-PRJ-2026-012',
      title: 'Delta Crest Asaba Commercial & Social Suite',
      clientUserId: 'usr-client-01',
      clientName: 'Delta Crest Hospitality Group',
      divisionSlug: 'production',
      category: 'Commercial production',
      projectManagerName: 'Chidinma Okafor',
      status: 'post_production',
      budgetMinor: 22_500_000_00,
      currency: 'NGN',
      startDate: '2026-10-15',
      targetCompletionDate: '2026-12-05',
      city: 'Asaba',
      state: 'Delta State',
      milestones: [
        { id: 'ms-1', title: 'Creative Treatment & Storyboard Sign-off', dueDate: '2026-10-25', completed: true },
        { id: 'ms-2', title: 'Principal Photography (Asaba Corridor)', dueDate: '2026-11-08', completed: true },
        { id: 'ms-3', title: 'Offline Cut & Colour Grade Delivery', dueDate: '2026-11-28', completed: false },
      ],
      deliverables: [
        { id: 'dlv-1', title: '90s Hero Commercial Master (4K ProRes)', status: 'in_review' },
        { id: 'dlv-2', title: '6x 15s Vertical Cutdowns', status: 'pending' },
      ],
      assignedCrewIds: ['usr-crew-01'],
      assignedTalentIds: ['tal-01', 'tal-02'],
      createdAt: now,
    },
    {
      id: 'prj-02',
      reference: 'TCS-PRJ-2026-015',
      title: 'South-South Sound Monolith Live Session Vol. 2',
      clientName: 'South-South Sound Collective',
      divisionSlug: 'production',
      category: 'Music videos',
      projectManagerName: 'Oghenekevwe Efe',
      status: 'pre_production',
      budgetMinor: 14_200_000_00,
      currency: 'NGN',
      startDate: '2026-11-10',
      targetCompletionDate: '2026-12-20',
      city: 'Warri',
      state: 'Delta State',
      milestones: [
        { id: 'ms-4', title: 'Stage Lighting Plot & Warri Set Rig', dueDate: '2026-11-24', completed: false },
      ],
      deliverables: [
        { id: 'dlv-3', title: 'Full Performance Film + Atmos Master', status: 'pending' },
      ],
      assignedCrewIds: ['usr-crew-01'],
      assignedTalentIds: ['tal-01'],
      createdAt: now,
    },
  ];

  const rentals: RentalRequestRecord[] = [
    {
      id: 'rnt-01',
      reference: 'RNT-2026-014',
      equipmentId: 'eq-01',
      equipmentName: 'ARRI Alexa Mini LF Production Package',
      locationCity: 'Asaba',
      requesterUserId: 'usr-client-01',
      requesterName: 'Ufuoma Onome',
      requesterEmail: 'client@verveafrica.example',
      requesterPhone: '+234 809 555 2200',
      startDate: '2026-12-10',
      endDate: '2026-12-12',
      days: 3,
      estimatedRentalMinor: 1_260_000_00,
      securityDepositMinor: 500_000_00,
      totalQuotedMinor: 1_854_500_00,
      currency: 'NGN',
      status: 'confirmed',
      projectNotes: 'Second unit pickup shoot in Asaba.',
      createdAt: now,
    },
    {
      id: 'rnt-02',
      reference: 'RNT-2026-021',
      equipmentId: 'eq-03',
      equipmentName: 'Aputure Electro Storm CS15 RGBWW Dual Kit',
      locationCity: 'Warri',
      requesterUserId: 'usr-crew-01',
      requesterName: 'Tega Ovie',
      requesterEmail: 'crew@studio.thrillz.org',
      requesterPhone: '+234 805 333 4422',
      startDate: '2026-12-18',
      endDate: '2026-12-19',
      days: 2,
      estimatedRentalMinor: 290_000_00,
      securityDepositMinor: 150_000_00,
      totalQuotedMinor: 461_750_00,
      currency: 'NGN',
      status: 'pending_approval',
      projectNotes: 'Night stage lighting test in Warri.',
      createdAt: now,
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'ntf-01',
      userId: 'usr-super-admin',
      title: 'New Abraka Talent Registration Pending Screening',
      body: 'Emeka Nwosu submitted an editorial photography profile in Abraka for verification review.',
      category: 'system',
      read: false,
      link: '/admin/talents',
      createdAt: now,
    },
    {
      id: 'ntf-02',
      userId: 'usr-super-admin',
      title: 'Partner Equipment Submission Pending Approval (Asaba)',
      body: 'Anioma Cine Optics Ltd submitted Teradek Bolt 6 LT 1500 in Asaba for catalogue listing.',
      category: 'rental',
      read: false,
      link: '/admin/equipment',
      createdAt: now,
    },
    {
      id: 'ntf-03',
      userId: 'usr-client-01',
      title: 'Deliverable Ready for Client Review',
      body: '90s Hero Commercial Master (4K ProRes) on TCS-PRJ-2026-012 is awaiting approval.',
      category: 'project',
      read: false,
      link: '/dashboard/projects',
      createdAt: now,
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'aud-01',
      actorUserId: 'usr-super-admin',
      actorEmail: 'admin@studio.thrillz.org',
      actorRoles: ['super_admin'],
      action: 'PHASE_1C_ALIGNED',
      entityType: 'system',
      entityId: 'phase-1c',
      summary: 'Aligned THRiLLZ Creative Studio to master THRiLLZ brand identity and Delta State launch hubs (Asaba, Warri, Abraka, Ughelli).',
      createdAt: now,
    },
  ];

  return {
    schemaVersion: '1d-supabase-auth',
    users,
    divisions,
    portfolio,
    talents,
    equipment,
    opportunities,
    applications: [
      {
        id: 'app-01',
        opportunityId: 'opp-01',
        userId: 'usr-talent-01',
        applicantName: 'Ejiro Okoh',
        applicantRole: 'represented_talent',
        note: 'Available across all three Asaba shoot dates with full commercial reel.',
        status: 'shortlisted',
        createdAt: now,
      },
    ],
    enquiries,
    projects,
    rentals,
    notifications,
    auditLogs,
    serviceLocations: buildInitialServiceLocations(),
    serviceCoverage: buildInitialCoverage(),
  };
}

const SEED_DEMO_USER_IDS = new Set([
  'usr-super-admin',
  'usr-pm-01',
  'usr-client-01',
  'usr-talent-01',
  'usr-talent-02',
  'usr-crew-01',
  'usr-vendor-01',
]);

function migrateDbToPhase1C(existing: StudioDatabase): { db: StudioDatabase; migrated: boolean } {
  let migrated = false;
  const fresh = createInitialSeedData();

  // Upgrade legacy database files created prior to Phase 1C or Shared Supabase Auth (1d)
  if (existing.schemaVersion !== '1c' && existing.schemaVersion !== '1d-supabase-auth') {
    migrated = true;

    // Preserve any user-created non-seed records (users, enquiries, rentals, portfolio, equipment, opportunities)
    const freshUserIds = new Set(fresh.users.map((u) => u.id));
    const customUsers = (existing.users || []).filter((u) => !freshUserIds.has(u.id));

    const freshEnqIds = new Set(fresh.enquiries.map((e) => e.id));
    const customEnquiries = (existing.enquiries || []).filter((e) => !freshEnqIds.has(e.id));

    const freshRentalIds = new Set(fresh.rentals.map((r) => r.id));
    const customRentals = (existing.rentals || []).filter((r) => !freshRentalIds.has(r.id));

    const freshEqIds = new Set(fresh.equipment.map((e) => e.id));
    const customEquipment = (existing.equipment || []).filter((e) => !freshEqIds.has(e.id));

    const freshPfIds = new Set(fresh.portfolio.map((p) => p.id));
    const customPortfolio = (existing.portfolio || []).filter((p) => !freshPfIds.has(p.id));

    const freshTalIds = new Set(fresh.talents.map((t) => t.id));
    const customTalents = (existing.talents || []).filter((t) => !freshTalIds.has(t.id));

    const freshOppIds = new Set(fresh.opportunities.map((o) => o.id));
    const customOpps = (existing.opportunities || []).filter((o) => !freshOppIds.has(o.id));

    const migratedDb: StudioDatabase = {
      ...fresh,
      users: [...fresh.users, ...customUsers],
      enquiries: [...customEnquiries, ...fresh.enquiries],
      rentals: [...customRentals, ...fresh.rentals],
      equipment: [...customEquipment, ...fresh.equipment],
      portfolio: [...customPortfolio, ...fresh.portfolio],
      talents: [...customTalents, ...fresh.talents],
      opportunities: [...customOpps, ...fresh.opportunities],
      applications: existing.applications?.length ? existing.applications : fresh.applications,
      auditLogs: [fresh.auditLogs[0], ...(existing.auditLogs || [])].slice(0, 250),
    };
    existing = migratedDb;
  }

  // Strip deprecated PBKDF2 password hashes & tag seed demo records cleanly
  if (existing.schemaVersion !== '1d-supabase-auth') {
    existing.schemaVersion = '1d-supabase-auth';
    migrated = true;
  }
  for (const user of existing.users || []) {
    const legacy = user as StoredUser & { passwordHash?: string };
    if ('passwordHash' in legacy) {
      delete legacy.passwordHash;
      migrated = true;
    }
    if (SEED_DEMO_USER_IDS.has(user.id) && !user.isSeedDemo) {
      user.isSeedDemo = true;
      migrated = true;
    }
  }

  if (!existing.serviceCoverage || existing.serviceCoverage.length === 0) {
    existing.serviceCoverage = buildInitialCoverage();
    migrated = true;
  }

  const LEGACY_HERO = '/src/assets/images/hero_cinema_set_1794940928230.jpg';
  for (const div of existing.divisions || []) {
    if (div.heroImage === LEGACY_HERO) {
      div.heroImage = IMG_HERO;
      migrated = true;
    }
    if (div.summary.includes('the THRiLLZ ecosystem')) {
      div.summary = div.summary.replace('the THRiLLZ ecosystem', 'THRiLLZ UNIVERSE');
      migrated = true;
    }
    if (div.id === 'div-05' && div.philosophy.startsWith('Every Thrill Leaves a Trail')) {
      div.philosophy =
        'Every Thrill Needs a Deal — we turn brand narratives into live cultural experiences, installations, and movements across Asaba, Warri, Abraka, and Ughelli.';
      migrated = true;
    }
    if (
      div.id === 'div-05' &&
      div.capabilities.includes('Integrated live capture & THRiLLZ TRAIL storytelling on site')
    ) {
      div.capabilities = div.capabilities.map((cap) =>
        cap === 'Integrated live capture & THRiLLZ TRAIL storytelling on site'
          ? 'Integrated live capture paired with TRAIL experience footprints & verified memory archives'
          : cap
      );
      migrated = true;
    }
  }
  for (const pf of existing.portfolio || []) {
    if (pf.coverImage === LEGACY_HERO) {
      pf.coverImage = IMG_HERO;
      migrated = true;
    }
    if (pf.clientName === 'THRiLLZ Ecosystem Partners') {
      pf.clientName = 'THRiLLZ UNIVERSE Partners';
      migrated = true;
    }
    if (
      pf.id === 'pf-03' &&
      pf.execution ===
        'Engineered modular weather-sealed truss lighting paired with THRiLLZ TRAIL guest check-ins and real-time creator reels.'
    ) {
      pf.execution =
        'Engineered modular weather-sealed truss lighting paired with TRAIL verified experience footprints, guest check-ins, and personal memory archives.';
      migrated = true;
    }
  }
  for (const enq of existing.enquiries || []) {
    if (enq.internalNotes && enq.internalNotes.includes('THRiLLZ ecosystem business referral')) {
      enq.internalNotes = enq.internalNotes.replace(
        'THRiLLZ ecosystem business referral',
        'THRiLLZ UNIVERSE business referral'
      );
      migrated = true;
    }
  }

  const talentImageUpgrades: Record<string, { from: string[]; to: string }> = {
    'tal-01': { from: [IMG_MUSIC], to: IMG_TALENT_EJIRO },
    'tal-02': { from: [IMG_HERO, LEGACY_HERO], to: IMG_TALENT_TEGA },
    'tal-03': { from: [IMG_ACTIVATION], to: IMG_TALENT_AMARA },
  };
  for (const tal of existing.talents || []) {
    const upgrade = talentImageUpgrades[tal.id];
    if (upgrade && upgrade.from.includes(tal.portraitUrl || '')) {
      tal.portraitUrl = upgrade.to;
      migrated = true;
    }
  }

  const equipmentImageUpgrades: Record<string, { from: string[]; to: string }> = {
    'eq-02': { from: [IMG_EQUIPMENT], to: IMG_EQUIP_ANAMORPHIC },
    'eq-04': { from: [IMG_EQUIPMENT], to: IMG_EQUIP_AUDIO },
    'eq-05': { from: [IMG_EQUIPMENT], to: IMG_COMMERCIAL },
  };
  for (const eq of existing.equipment || []) {
    const upgrade = equipmentImageUpgrades[eq.id];
    if (upgrade && upgrade.from.includes(eq.imageUrl || '')) {
      eq.imageUrl = upgrade.to;
      migrated = true;
    }
  }

  return { db: existing, migrated };
}

let memoryDb: StudioDatabase | null = null;

export function loadDb(): StudioDatabase {
  if (memoryDb) return memoryDb;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StudioDatabase;
      const { db, migrated } = migrateDbToPhase1C(parsed);
      memoryDb = db;
      if (migrated) {
        saveDb(memoryDb);
      }
      return memoryDb;
    }
  } catch (err) {
    console.warn('Database read warning, initializing seed state:', err);
  }
  memoryDb = createInitialSeedData();
  saveDb(memoryDb);
  return memoryDb;
}

export function saveDb(db: StudioDatabase): void {
  memoryDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist local studio database:', err);
  }
}

export function sanitizeUser(user: StoredUser): PublicUser {
  const { isSeedDemo: _seed, ...rest } = user as StoredUser & { passwordHash?: string };
  delete rest.passwordHash;
  return rest;
}

export function appendAuditLog(
  db: StudioDatabase,
  actor: { id: string; email: string; roles: UserRole[] },
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): void {
  db.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: actor.id,
    actorEmail: actor.email,
    actorRoles: actor.roles,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 250) {
    db.auditLogs.length = 250;
  }
}
