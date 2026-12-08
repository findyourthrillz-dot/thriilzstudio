import { THRILLZ_ECOSYSTEM_CONFIG, type EcosystemHookDescriptor } from '../../src/config/ecosystem';
import { getIntegrationStatus } from '../supabaseStatus';

export interface EcosystemBridgeStatus {
  parentPlatform: string;
  parentUrl: string;
  studioDomain: string;
  sharedSupabaseConfigured: boolean;
  sharedAuthReady: boolean;
  geography: {
    defaultCity: string;
    defaultState: string;
    defaultCountry: string;
    defaultCurrency: string;
    defaultTimezone: string;
    launchCities: typeof THRILLZ_ECOSYSTEM_CONFIG.geography.launchCities;
  };
  hooks: EcosystemHookDescriptor[];
  repositoryAccessNotes: string[];
}

export function getEcosystemBridgeStatus(): EcosystemBridgeStatus {
  const sys = getIntegrationStatus();

  return {
    parentPlatform: THRILLZ_ECOSYSTEM_CONFIG.parentBrand,
    parentUrl: THRILLZ_ECOSYSTEM_CONFIG.parentUrl,
    studioDomain: 'studio.thrillz.org',
    sharedSupabaseConfigured: sys.supabaseConfigured,
    sharedAuthReady: Boolean(
      sys.supabaseAuthReady &&
        sys.supabaseClientReady &&
        (process.env.THRILLZ_SHARED_AUTH_ENABLED !== 'false')
    ),
    geography: {
      defaultCity: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultCity,
      defaultState: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultState,
      defaultCountry: THRILLZ_ECOSYSTEM_CONFIG.geography.defaultCountry,
      defaultCurrency: sys.defaultCurrency,
      defaultTimezone: sys.defaultTimezone,
      launchCities: THRILLZ_ECOSYSTEM_CONFIG.geography.launchCities,
    },
    hooks: THRILLZ_ECOSYSTEM_CONFIG.integrationHooks,
    repositoryAccessNotes: [
      'Public thrillz.org brand assets (logo, palette, typography, Delta State launch cities) verified directly from live thrillz.org.',
      'Studio schema remains safely isolated under studio_* tables with nullable thrillz_user_id and thrillz_business_id foreign-reference slots.',
      'Direct Supabase cross-table reads on thrillz.org businesses/bookings/TRAIL are prepared as typed contracts and require parent thrillz.org repository & Supabase schema access before live query wiring.',
    ],
  };
}
