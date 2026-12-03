import { handleStaticDemoRequest, StaticHttpError } from './staticDemoEngine';

const TOKEN_KEY = 'phishguard_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function runStaticFallback<T>(
  path: string,
  options: RequestInit,
  token: string | null
): Promise<T> {
  try {
    return await handleStaticDemoRequest<T>(path, options, token);
  } catch (err) {
    if (err instanceof StaticHttpError) {
      throw new ApiError(err.message, err.status);
    }
    throw err;
  }
}

function isKnownStaticOnlyHost(): boolean {
  if (API_BASE || typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.netlify.app') ||
    host.endsWith('.github.io') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com')
  );
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();

  // If user already holds a static-demo token or app is on a static CDN without API_BASE, use static engine directly
  if ((token && token.startsWith('static-demo.')) || isKnownStaticOnlyHost()) {
    return runStaticFallback<T>(path, options, token);
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    if (!API_BASE) {
      return runStaticFallback<T>(path, options, token);
    }
    throw new ApiError('Unable to reach PhishGuard API server', 503);
  }

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  // On static hosts (e.g., Netlify), /api/* returns HTML (404/405/index.html) rather than JSON
  if (!isJson) {
    return runStaticFallback<T>(path, options, token);
  }

  if (res.status === 401) {
    const errBody = await res.json().catch(() => ({ error: 'Unauthorized' }));
    throw new ApiError(errBody.error || 'Authentication failed', 401);
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(errBody.error || `Request failed (${res.status})`, res.status);
  }

  return res.json() as Promise<T>;
}

export async function downloadCampaignCsv(campaignId: number): Promise<void> {
  const token = getStoredToken();
  const path = `/api/admin/analytics/export/${campaignId}`;
  let blob: Blob;

  if (token && token.startsWith('static-demo.')) {
    const csvText = await runStaticFallback<string>(path, { method: 'GET' }, token);
    blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
  } else {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok && contentType.includes('application/json')) {
      throw new ApiError('Failed to export campaign CSV', res.status);
    }
    if (!res.ok || contentType.includes('text/html')) {
      const csvText = await runStaticFallback<string>(path, { method: 'GET' }, token);
      blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    } else {
      blob = await res.blob();
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `phishguard-campaign-${campaignId}-results.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
