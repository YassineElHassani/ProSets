const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface ApiOptions extends RequestInit {
  token?: string;
}

export async function apiRequest(
  endpoint: string,
  options: ApiOptions = {}
): Promise<Response> {
  const { token, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (options.headers) {
    Object.assign(headers, options.headers);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  return response;
}

/**
 * Fetches a fresh access token from the /auth/access-token route that is
 * automatically mounted by proxy.ts (the @auth0/nextjs-auth0 middleware).
 */
async function getAccessToken(): Promise<string> {
  const res = await fetch('/auth/access-token');
  if (!res.ok) {
    // Redirect to login when the session has expired
    window.location.href = '/auth/login?returnTo=' + encodeURIComponent(window.location.pathname);
    throw new Error('Not authenticated');
  }
  const data = await res.json();
  return data.token as string;
}

export function useApi() {
  const request = async (endpoint: string, options: RequestInit = {}) => {
    try {
      const token = await getAccessToken();
      return await apiRequest(endpoint, { ...options, token });
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  };

  const get = (endpoint: string) => request(endpoint, { method: 'GET' });

  const post = (endpoint: string, data?: any) =>
    request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });

  const patch = (endpoint: string, data?: any) =>
    request(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });

  const del = (endpoint: string) => request(endpoint, { method: 'DELETE' });

  return { request, get, post, patch, delete: del };
}

export { getAccessToken };
