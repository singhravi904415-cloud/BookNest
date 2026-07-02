import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';

const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
const ACCESS_TOKEN_KEY = 'booknest_access_token';
const REFRESH_TOKEN_KEY = 'booknest_refresh_token';
let accessToken: string | null = null;
let refreshToken: string | null = null;
let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

function getStoredAccessToken(): string | null {
  if (accessToken) return accessToken;
  if (typeof window === 'undefined') return null;
  try {
    accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    accessToken = null;
  }
  return accessToken;
}

function getStoredRefreshToken(): string | null {
  if (refreshToken) return refreshToken;
  if (typeof window === 'undefined') return null;
  try {
    refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    refreshToken = null;
  }
  return refreshToken;
}

export function setAuthTokens(access: string, refresh: string) {
  accessToken = access;
  refreshToken = refresh;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, access);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    } catch {
      // Ignore storage failures in private browsing or restricted environments.
    }
  }
}

export function clearAuthTokens() {
  accessToken = null;
  refreshToken = null;
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Ignore storage failures in private browsing or restricted environments.
    }
  }
}

export function hasAccessToken() {
  return Boolean(accessToken);
}

async function refreshAccessToken() {
  const token = getStoredRefreshToken();
  if (!token) throw new Error('No refresh token available');

  const refreshResponse = await axios.post(
    `${BACKEND_URL}/auth/refresh`,
    { refresh_token: token },
    { withCredentials: true }
  );

  const { access_token, refresh_token } = refreshResponse.data;
  setAuthTokens(access_token, refresh_token);
  return access_token;
}

const api = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
});

api.interceptors.request.use((config: AxiosRequestConfig) => {
  if (!config.headers) config.headers = {};
  const token = accessToken || getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push((token) => {
            if (!originalRequest.headers) originalRequest.headers = {};
            if (token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();
        refreshQueue.forEach((cb) => cb(newToken));
        refreshQueue = [];
        return api(originalRequest);
      } catch (refreshError) {
        clearAuthTokens();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function logout() {
  clearAuthTokens();
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
}

export async function initializeSession() {
  if (!accessToken) {
    getStoredAccessToken();
  }

  if (!accessToken && getStoredRefreshToken()) {
    try {
      await refreshAccessToken();
    } catch {
      clearAuthTokens();
    }
  }
}

export default api;
