import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseBrowserConfigured = Boolean(
  supabaseUrl.startsWith('http') && supabaseAnonKey.length > 20
);

let browserClient: SupabaseClient | null = null;

if (isSupabaseBrowserConfigured) {
  browserClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'thrillz_studio_supabase_auth',
    },
  });
}

export const supabase = browserClient;

export function getSupabaseConfigError(): string {
  return 'Supabase Auth is not configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for the THRiLLZ Supabase project.';
}

export function getAuthRedirectUrl(path: string): string {
  const configuredBase = (import.meta.env.VITE_SUPABASE_AUTH_REDIRECT_URL || '').trim();
  const origin =
    configuredBase ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://studio.thrillz.org');
  const normalizedBase = origin.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}
