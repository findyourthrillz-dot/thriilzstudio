import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CurrencyCode, SystemIntegrationStatus } from '../src/shared/types';
import { THRILLZ_ECOSYSTEM_CONFIG } from '../src/config/ecosystem';

function getServerSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
}

function getServerSupabaseAnonKey(): string {
  return (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
}

export function getIntegrationStatus(): SystemIntegrationStatus {
  const supabaseUrl = getServerSupabaseUrl();
  const browserUrl = (process.env.VITE_SUPABASE_URL || '').trim();
  const browserAnon = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const serverAnon = getServerSupabaseAnonKey();
  const supabaseService = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  const supabaseClientReady = Boolean(browserUrl.startsWith('http') && browserAnon.length > 20);
  const supabaseAuthReady = Boolean(supabaseUrl.startsWith('http') && serverAnon.length > 20);
  const supabaseAdminReady = Boolean(supabaseUrl.startsWith('http') && supabaseService.length > 20);
  const supabaseConfigured = supabaseClientReady && supabaseAuthReady;

  const defaultCurrency = (process.env.DEFAULT_CURRENCY as CurrencyCode) || 'NGN';

  return {
    databaseMode: supabaseAdminReady ? 'supabase_postgres' : 'local_persistent_store',
    supabaseConfigured,
    supabaseClientReady,
    supabaseAuthReady,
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
      'Shared THRiLLZ Supabase Auth identity (auth.uid()) mapped cleanly to isolated studio_* tables & Studio-specific RBAC roles — preserves existing thrillz.org production tables.',
  };
}

let cachedAuthVerifierKey = '';
let cachedAuthVerifierClient: SupabaseClient | null = null;

/**
 * Server-side Supabase Auth client using the public anon/publishable key strictly
 * to validate Bearer access tokens via `supabase.auth.getUser(token)`.
 * Never persists sessions or trusts unverified JWT payloads.
 */
export function getSupabaseAuthVerifierClient(): SupabaseClient | null {
  const url = getServerSupabaseUrl();
  const anonKey = getServerSupabaseAnonKey();
  if (!url.startsWith('http') || anonKey.length < 20) {
    return null;
  }
  const cacheKey = `${url}::${anonKey}`;
  if (!cachedAuthVerifierClient || cachedAuthVerifierKey !== cacheKey) {
    cachedAuthVerifierKey = cacheKey;
    cachedAuthVerifierClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedAuthVerifierClient;
}

let cachedAdminKey = '';
let cachedAdminClient: SupabaseClient | null = null;

/**
 * Privileged server-only Supabase client (service-role key).
 * NEVER exposed to Vite bundles or client endpoints.
 */
export function getSupabaseServerAdminClient(): SupabaseClient | null {
  const url = getServerSupabaseUrl();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url.startsWith('http') || serviceKey.length < 20) {
    return null;
  }
  const cacheKey = `${url}::${serviceKey}`;
  if (!cachedAdminClient || cachedAdminKey !== cacheKey) {
    cachedAdminKey = cacheKey;
    cachedAdminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return cachedAdminClient;
}
