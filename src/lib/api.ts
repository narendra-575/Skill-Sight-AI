import { auth } from './firebase';

export const LOCAL_TOKEN_KEY = 'skillsight_auth_token';

export function getLocalAuthToken(): string | null {
  try {
    return localStorage.getItem(LOCAL_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setLocalAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(LOCAL_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(LOCAL_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function resolveBearerToken(): Promise<string> {
  const localToken = getLocalAuthToken();
  if (localToken) return localToken;

  const currentUser = auth.currentUser;
  if (currentUser) {
    return await currentUser.getIdToken();
  }

  throw new Error('Please sign in to continue.');
}

export async function callAiApi<TResponse>(endpoint: string, payload: unknown): Promise<TResponse> {
  const token = await resolveBearerToken();
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & TResponse;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export async function callBackendApi<TResponse>(
  endpoint: string,
  options: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown; authRequired?: boolean } = {}
): Promise<TResponse> {
  const { method = 'GET', body, authRequired = true } = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authRequired) {
    headers.Authorization = `Bearer ${await resolveBearerToken()}`;
  }
  const response = await fetch(endpoint, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & TResponse;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}
