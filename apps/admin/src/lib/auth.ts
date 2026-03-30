import { getBrowserHostContext } from './host-context';

type AuthUser = {
  id: string;
  email: string;
  role: string;
  tenantId: string | null;
  authVersion: number;
  setupCompleted: boolean | null;
};

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};

const SUPER_ADMIN_SESSION_KEY = 'super_admin_session';

function getStorageKey() {
  const context = getBrowserHostContext();

  if (context.type === 'tenant') {
    return `tenant_admin_session:${context.subdomain}`;
  }

  return SUPER_ADMIN_SESSION_KEY;
}

export function getAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const rawSession = window.localStorage.getItem(getStorageKey());
  if (!rawSession) {
    return null;
  }

  try {
    return JSON.parse(rawSession) as AuthSession;
  } catch {
    window.localStorage.removeItem(getStorageKey());
    return null;
  }
}

export function getAccessToken() {
  return getAuthSession()?.accessToken ?? null;
}

export function setAuthSession(session: AuthSession) {
  window.localStorage.setItem(getStorageKey(), JSON.stringify(session));
}

export function clearAuthSession() {
  window.localStorage.removeItem(getStorageKey());
}
