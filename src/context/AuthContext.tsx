import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  getAuthRedirectUrl,
  getSupabaseConfigError,
  isSupabaseBrowserConfigured,
  supabase,
} from '../lib/supabase';
import { api, ApiError, type AuthMeResponse } from '../services/api';
import type { PublicUser } from '../shared/types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  country: string;
  organisationName?: string;
  accountType: string;
  talentCategory?: string;
  password: string;
}

export interface RegisterResult {
  requiresEmailVerification: boolean;
  email: string;
  user?: PublicUser;
  onboardingRequired?: boolean;
}

export interface LoginResult {
  user: PublicUser | null;
  onboardingRequired: boolean;
}

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  supabaseConfigured: boolean;
  onboardingRequired: boolean;
  authIdentity: AuthMeResponse['authIdentity'] | null;
  sessionExpired: boolean;
  recoveryMode: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  completeOnboarding: (payload: Record<string, unknown>) => Promise<PublicUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingRequired, setOnboardingRequired] = useState(false);
  const [authIdentity, setAuthIdentity] = useState<AuthMeResponse['authIdentity'] | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const syncWithSession = useCallback(async (session: Session | null) => {
    if (!session?.access_token) {
      setUser(null);
      setOnboardingRequired(false);
      setAuthIdentity(null);
      setLoading(false);
      return { user: null, onboardingRequired: false };
    }

    try {
      const me = await api.me(session.access_token);
      setAuthIdentity(me.authIdentity || null);
      setSessionExpired(false);

      if (me.user) {
        setUser(me.user);
        setOnboardingRequired(false);
        return { user: me.user, onboardingRequired: false };
      }

      if (me.onboardingRequired && me.hasMetadataDraft) {
        try {
          const onboarded = await api.completeOnboarding({}, session.access_token);
          setUser(onboarded.user);
          setOnboardingRequired(false);
          return { user: onboarded.user, onboardingRequired: false };
        } catch {
          // Fall back to explicit onboarding screen if metadata was incomplete/invalid
          setUser(null);
          setOnboardingRequired(true);
          return { user: null, onboardingRequired: true };
        }
      }

      setUser(null);
      setOnboardingRequired(Boolean(me.onboardingRequired));
      return { user: null, onboardingRequired: Boolean(me.onboardingRequired) };
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        if (supabase) {
          await supabase.auth.signOut().catch(() => {});
        }
        setSessionExpired(true);
      }
      setUser(null);
      setOnboardingRequired(false);
      setAuthIdentity(null);
      return { user: null, onboardingRequired: false };
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!supabase) {
      setUser(null);
      setOnboardingRequired(false);
      setAuthIdentity(null);
      setLoading(false);
      return;
    }
    const { data } = await supabase.auth.getSession();
    await syncWithSession(data.session);
  }, [syncWithSession]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) {
          return syncWithSession(data.session);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setRecoveryMode(false);
      }
      void syncWithSession(session);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [syncWithSession]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      if (!supabase) {
        throw new Error(getSupabaseConfigError());
      }
      setSessionExpired(false);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          throw new Error(
            'Your email address has not been confirmed yet. Check your inbox for the verification link or request a new one below.'
          );
        }
        throw new Error(error.message);
      }
      const synced = await syncWithSession(data.session);
      if (synced.user) {
        void api.logAuthAuditEvent('signed_in').catch(() => {});
      }
      return synced;
    },
    [syncWithSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<RegisterResult> => {
      if (!supabase) {
        throw new Error(getSupabaseConfigError());
      }
      setSessionExpired(false);
      const normalizedEmail = payload.email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: payload.password,
        options: {
          emailRedirectTo: getAuthRedirectUrl('/auth/callback'),
          data: {
            full_name: payload.fullName.trim(),
            studio_onboarding: {
              fullName: payload.fullName.trim(),
              phone: payload.phone.trim(),
              city: payload.city.trim(),
              state: payload.state.trim(),
              country: payload.country.trim(),
              organisationName: payload.organisationName?.trim() || '',
              accountType: payload.accountType,
              talentCategory: payload.talentCategory?.trim() || '',
            },
          },
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.session) {
        return {
          requiresEmailVerification: true,
          email: normalizedEmail,
        };
      }

      const synced = await syncWithSession(data.session);
      if (synced.user) {
        return {
          requiresEmailVerification: false,
          email: normalizedEmail,
          user: synced.user,
        };
      }

      const onboarded = await api.completeOnboarding(
        {
          fullName: payload.fullName,
          phone: payload.phone,
          city: payload.city,
          state: payload.state,
          country: payload.country,
          organisationName: payload.organisationName,
          accountType: payload.accountType,
          talentCategory: payload.talentCategory,
        },
        data.session.access_token
      );
      setUser(onboarded.user);
      setOnboardingRequired(false);
      return {
        requiresEmailVerification: false,
        email: normalizedEmail,
        user: onboarded.user,
      };
    },
    [syncWithSession]
  );

  const completeOnboarding = useCallback(
    async (payload: Record<string, unknown>): Promise<PublicUser> => {
      if (!supabase) {
        throw new Error(getSupabaseConfigError());
      }
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        throw new Error('Your session expired before Studio onboarding completed. Please sign in again.');
      }
      const res = await api.completeOnboarding(payload, token);
      setUser(res.user);
      setOnboardingRequired(false);
      return res.user;
    },
    []
  );

  const logout = useCallback(async () => {
    if (user) {
      await api.logAuthAuditEvent('signed_out').catch(() => {});
    }
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setOnboardingRequired(false);
    setAuthIdentity(null);
    setRecoveryMode(false);
    setSessionExpired(false);
  }, [user]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) {
      throw new Error(getSupabaseConfigError());
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl('/auth/reset-password'),
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (!supabase) {
        throw new Error(getSupabaseConfigError());
      }
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        throw new Error(error.message);
      }
      setRecoveryMode(false);
      const { data: sess } = await supabase.auth.getSession();
      if (sess.session && data.user) {
        await syncWithSession(sess.session);
        void api.logAuthAuditEvent('password_updated').catch(() => {});
      }
    },
    [syncWithSession]
  );

  const resendVerificationEmail = useCallback(async (email: string) => {
    if (!supabase) {
      throw new Error(getSupabaseConfigError());
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: getAuthRedirectUrl('/auth/callback'),
      },
    });
    if (error) {
      throw new Error(error.message);
    }
  }, []);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        supabaseConfigured: isSupabaseBrowserConfigured,
        onboardingRequired,
        authIdentity,
        sessionExpired,
        recoveryMode,
        login,
        register,
        completeOnboarding,
        logout,
        refreshUser,
        requestPasswordReset,
        updatePassword,
        resendVerificationEmail,
        clearSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
