import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/+$/, '');
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';
const ACCESS_TOKEN_KEY = 'prepmate_auth_token';
const REFRESH_TOKEN_KEY = 'prepmate_refresh_token';

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

let refreshInProgress: Promise<string> | null = null;

// Request interceptor to attach JWT token if available
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 Unauthorized / expired sessions
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const request = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isAuthRequest = typeof request?.url === 'string' && request.url.startsWith('/auth/');
    if (error.response?.status === 401 && request && !request._retry && !isAuthRequest) {
      request._retry = true;
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        try {
          if (!refreshInProgress) {
            refreshInProgress = axios
              .post<{ token: string; refreshToken: string }>(`${BASE_URL}/auth/refresh`, { refreshToken })
              .then(({ data }) => {
                localStorage.setItem(ACCESS_TOKEN_KEY, data.token);
                localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
                return data.token;
              })
              .finally(() => {
                refreshInProgress = null;
              });
          }
          const newToken = await refreshInProgress;
          request.headers.Authorization = `Bearer ${newToken}`;
          return axiosInstance.request(request);
        } catch {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
          window.dispatchEvent(new CustomEvent('prepmate:session-expired'));
        }
      } else {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        window.dispatchEvent(new CustomEvent('prepmate:session-expired'));
      }
    }
    if (axios.isAxiosError(error)) {
      const detail = error.response?.data?.detail;
      if (typeof detail === 'string') error.message = detail;
    }
    return Promise.reject(error);
  }
);

// Generic wrapper method for API calls with built-in mock fallback
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
  url: string,
  data?: unknown,
  mockFallbackHandler?: () => T | Promise<T>
): Promise<T> {
  if (USE_MOCK_API && mockFallbackHandler) {
    // Artificial small delay for realistic UX loading state simulation
    await new Promise((res) => setTimeout(res, 200));
    return mockFallbackHandler();
  }

  const response = await axiosInstance.request<T>({
    method,
    url,
    params: method === 'GET' ? data : undefined,
    data: method === 'GET' ? undefined : data,
  });
  return response.data;
}

export function saveAuthTokens(accessToken: string, refreshToken?: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearAuthTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
