import type { NextFunction, Request, Response } from 'express';
import { hasPermission, type Permission } from '../src/shared/domain';
import type { PublicUser, UserRole } from '../src/shared/types';
import {
  extractBearerToken,
  resolveOrLinkStudioUser,
  type SupabaseVerifiedIdentity,
} from './authResolution';
import { loadDb, sanitizeUser, saveDb } from './store';
import { getSupabaseAuthVerifierClient } from './supabaseStatus';

export interface AuthenticatedRequest extends Request {
  currentUser?: PublicUser;
  supabaseIdentity?: SupabaseVerifiedIdentity;
  authFailure?: {
    status: 401 | 403 | 409 | 503;
    error: string;
    code: string;
  };
}

export interface VerifyTokenOutcome {
  identity: SupabaseVerifiedIdentity | null;
  failure?: {
    status: 401 | 503;
    error: string;
    code: string;
  };
}

/**
 * Validates an incoming Supabase Auth Bearer token using the official
 * `@supabase/supabase-js` verifier client (`auth.getUser(token)`).
 * Never falls back to unverified JWT decoding or custom password tokens.
 */
export async function verifySupabaseBearerToken(token: string): Promise<VerifyTokenOutcome> {
  const supabase = getSupabaseAuthVerifierClient();
  if (!supabase) {
    return {
      identity: null,
      failure: {
        status: 503,
        error: 'Shared Supabase Auth is not configured on the server.',
        code: 'supabase_auth_unconfigured',
      },
    };
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    const user = data?.user;
    const userEmail = user?.email;
    if (error || !user || !userEmail) {
      return {
        identity: null,
        failure: {
          status: 401,
          error: 'Your Supabase session has expired or is invalid. Please sign in again.',
          code: 'session_invalid_or_expired',
        },
      };
    }

    return {
      identity: {
        id: user.id,
        email: userEmail.toLowerCase(),
        emailConfirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
        emailConfirmedAt: user.email_confirmed_at || user.confirmed_at || undefined,
        userMetadata: (user.user_metadata as Record<string, unknown> | undefined) || {},
      },
    };
  } catch {
    return {
      identity: null,
      failure: {
        status: 401,
        error: 'Unable to validate Supabase session token.',
        code: 'session_verification_failed',
      },
    };
  }
}

/**
 * Express middleware that inspects `Authorization: Bearer <token>`,
 * validates it with Supabase Auth (`auth.getUser(token)`), and maps it to a
 * Studio profile without trusting client-supplied user IDs or role headers.
 */
export async function attachSupabaseAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next();
    return;
  }

  const outcome = await verifySupabaseBearerToken(token);
  if (!outcome.identity) {
    req.authFailure = outcome.failure;
    next();
    return;
  }

  req.supabaseIdentity = outcome.identity;

  const db = loadDb();
  const resolved = resolveOrLinkStudioUser(outcome.identity, db.users);
  if (resolved.status === 'matched' || resolved.status === 'linked') {
    if (resolved.updated) {
      saveDb(db);
    }
    req.currentUser = sanitizeUser(resolved.user);
  } else if (
    resolved.status === 'suspended' ||
    resolved.status === 'unverified_link_blocked' ||
    resolved.status === 'conflict'
  ) {
    req.authFailure = {
      status: resolved.httpStatus,
      error: resolved.error,
      code: resolved.status,
    };
  }

  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    if (req.authFailure) {
      res.status(req.authFailure.status).json({
        error: req.authFailure.error,
        code: req.authFailure.code,
      });
      return;
    }
    if (req.supabaseIdentity) {
      res.status(403).json({
        error: 'Complete your Studio profile onboarding to access this workspace.',
        code: 'studio_onboarding_required',
      });
      return;
    }
    res.status(401).json({
      error: 'Authentication required. Please sign in with your THRiLLZ / Studio account.',
      code: 'authentication_required',
    });
    return;
  }
  next();
}

export function requirePermission(permission: Permission) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      requireAuth(req, res, () => {
        // unreachable unless currentUser set
      });
      return;
    }
    if (!hasPermission(req.currentUser.roles, permission)) {
      res.status(403).json({
        error: 'Insufficient permissions for this operation.',
        requiredPermission: permission,
      });
      return;
    }
    next();
  };
}

export function requireAnyRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      requireAuth(req, res, () => {
        // unreachable unless currentUser set
      });
      return;
    }
    const ok = req.currentUser.roles.some((r) => allowedRoles.includes(r));
    if (!ok) {
      res.status(403).json({ error: 'Role not authorized for this resource.' });
      return;
    }
    next();
  };
}
