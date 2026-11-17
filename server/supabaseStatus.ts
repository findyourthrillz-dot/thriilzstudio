import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CurrencyCode, SystemIntegrationStatus } from '../src/shared/types';
import { THRILLZ_ECOSYSTEM_CONFIG } from '../src/config/ecosystem';

export function getIntegrationStatus(): SystemIntegrationStatus {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseAnon = process.env.VITE_SUPABASE_ANON_KEY || '';
  const supabaseService = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  const supabaseClientReady = Boolean(supabaseUrl.startsWith('http') && supabaseAnon.length > 20);
  const supabaseAdminReady = Boolean(supabaseUrl.startsWith('http') && supabaseService.length > 20);
  const supabaseConfigured = supabaseClientReady && supabaseAdminReady;

  const defaultCurrency = (process.env.DEFAULT_CURRENCY as CurrencyCode) || 'NGN';

  return {
    databaseMode: supabaseAdminReady ? 'supabase_postgres' : 'local_persistent_store',
    supabaseConfigured,
    supabaseClientReady,
    supabaseAdminReady,
    googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY.length > 8),
    emailProviderConfigured: Boolean(process.env.EMAIL_PROVIDER && process.env.EMAIL_PROVIDER.trim().length > 0),
    paymentGatewayConfigured: Boolean(
      process.env.PAYMENT_GATEWAY_PROVIDER && process.env.PAYMENT_GATEWAY_PROVIDER.trim().length > 0
    ),
    defaultCity: process.env.DEFAULT_CITY || THRILLZ_ECOSYSTEM_CONFIG.geography.defaultCity,
    defaultState: process.env.DEFAULT_STATE || THRILLZ_ECOSYSTEM_CONFIG.geography.defaultState,
    defaultCountry: process.env.DEFAULT_COUNTRY || 'Nigeria',
    defaultCurrency: ['NGN', 'USD', 'GBP', 'EUR'].includes(defaultCurrency) ? defaultCurrency : 'NGN',
    defaultTimezone: process.env.DEFAULT_TIMEZONE || 'Africa/Lagos',
    parentEcosystemUrl: THRILLZ_ECOSYSTEM_CONFIG.parentUrl,
    ecosystemBoundary:
      'Isolated studio_* PostgreSQL namespace with nullable thrillz_user_id / thrillz_business_id bridge keys — preserves existing thrillz.org production tables.',
  };
}

let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseServerAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url.startsWith('http') || serviceKey.length < 20) {
    return null;
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedAdminClient;
}
