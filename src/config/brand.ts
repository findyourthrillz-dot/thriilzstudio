import { THRILLZ_ECOSYSTEM_CONFIG } from './ecosystem';

export interface BrandAssetConfig {
  masterBrand: string;
  studioName: string;
  shortMark: string;
  domain: string;
  parentDomain: string;
  parentUrl: string;
  studioRole: string;
  tagline: string;
  studioSlogan: string;
  studioSloganLines: readonly [string, string];
  supportingStatement: string;
  parentSlogan: string;
  trailSlogan: string;
  ecosystemTagline: string;
  philosophy: string;
  contactEmail: string;
  ecosystemSupportEmail: string;
  contactPhone: string;
  headquarters: string;
  defaultCity: string;
  defaultState: string;
  defaultCountry: string;
  defaultCurrency: 'NGN' | 'USD' | 'GBP' | 'EUR';
  defaultTimezone: string;
  logos: {
    primarySvgUrl: string;
    faviconSvgUrl: string;
    primarySvgText: string;
  };
  palette: {
    canvas: string;
    surface: string;
    surfaceElevated: string;
    surfaceMuted: string;
    border: string;
    borderSubtle: string;
    ink: string;
    inkMuted: string;
    accent: string;
    accentHover: string;
    accentInk: string;
    goldAccent: string;
    sealAmber: string;
  };
  media: {
    heroCinemaSet: string;
    portfolioCommercial: string;
    portfolioMusicVideo: string;
    portfolioActivation: string;
    equipmentRig: string;
  };
}

export const BRAND_CONFIG: BrandAssetConfig = {
  masterBrand: 'THRiLLZ',
  studioName: 'THRiLLZ Creative Studio',
  shortMark: 'Creative Studio',
  studioRole: 'The Creative Arm of THRiLLZ',
  domain: 'studio.thrillz.org',
  parentDomain: 'thrillz.org',
  parentUrl: THRILLZ_ECOSYSTEM_CONFIG.parentUrl,
  tagline: 'EVERY THRILL NEEDS A DEAL.',
  studioSlogan: 'EVERY THRILL NEEDS A DEAL.',
  studioSloganLines: ['EVERY THRILL', 'NEEDS A DEAL.'],
  supportingStatement:
    'We turn ideas into experiences, stories into movements, and creative visions into work that demands attention.',
  parentSlogan: THRILLZ_ECOSYSTEM_CONFIG.parentSlogan,
  trailSlogan: THRILLZ_ECOSYSTEM_CONFIG.trailSlogan,
  ecosystemTagline: THRILLZ_ECOSYSTEM_CONFIG.parentSlogan,
  philosophy:
    'WE DON’T JUST CREATE IDEAS. WE HAVE THE PEOPLE, RESOURCES AND PRODUCTION CAPABILITIES TO BRING THEM TO LIFE.',
  contactEmail: 'studio@thrillz.org',
  ecosystemSupportEmail: THRILLZ_ECOSYSTEM_CONFIG.supportEmail,
  contactPhone: '+234 800 847 4559',
  headquarters: 'Delta State, Nigeria · Asaba & Warri Launch Hubs',
  defaultCity: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultCity,
  defaultState: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultState,
  defaultCountry: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultCountry,
  defaultCurrency: 'NGN',
  defaultTimezone: 'Africa/Lagos',
  logos: {
    primarySvgUrl: '/assets/thrillz-logo.svg',
    faviconSvgUrl: '/favicon.svg',
    primarySvgText: 'THRiLLZ',
  },
  palette: {
    // Official THRiLLZ palette directly inherited from thrillz.org
    canvas: '#0A0A0A',
    surface: '#121212',
    surfaceElevated: '#181818',
    surfaceMuted: '#1F1F1F',
    border: '#262626',
    borderSubtle: '#1F1F1F',
    ink: '#FFFFFF',
    inkMuted: '#A3A3A3',
    accent: '#FF4D00',
    accentHover: '#FF6624',
    accentInk: '#0A0A0A',
    goldAccent: '#FFB703',
    sealAmber: '#F59E0B',
  },
  media: {
    heroCinemaSet: '/src/assets/images/hero_delta_cinema_set_1794942890472.jpg',
    portfolioCommercial: '/src/assets/images/portfolio_commercial_film_1794940928981.jpg',
    portfolioMusicVideo: '/src/assets/images/portfolio_music_video_1794940928823.jpg',
    portfolioActivation: '/src/assets/images/portfolio_brand_activation_1794940929402.jpg',
    equipmentRig: '/src/assets/images/equipment_cinema_rig_1794940930525.jpg',
  },
};
