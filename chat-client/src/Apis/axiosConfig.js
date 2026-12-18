import axios from 'axios';
import { SERVER_ENDPOINT } from '../Config/clientConfigs';

const ACCESS_TOKEN_KEY = 'accessToken';
const SESSION_FLAG_KEY = 'hasSession';

export function isTokenExpired(token) {
  if (!token) return true;

  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));

    return typeof payload.exp === 'number' ? payload.exp * 1000 <= Date.now() : false;
  } catch {
    return true;
  }
}

export function getStoredAccessToken() {
  try {
    const token = JSON.parse(localStorage.getItem(ACCESS_TOKEN_KEY));
    return token && !isTokenExpired(token) ? token : null;
  } catch {
    return null;
  }
}

export function setStoredAccessToken(token) {
  if (!token) return;

  localStorage.setItem(ACCESS_TOKEN_KEY, JSON.stringify(token));
  localStorage.setItem(SESSION_FLAG_KEY, 'true');
}

export function clearStoredAccessToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(SESSION_FLAG_KEY);
}

export function hasStoredSession() {
  return localStorage.getItem(SESSION_FLAG_KEY) === 'true';
}

const axiosInstance = axios.create({
  baseURL: SERVER_ENDPOINT,
  withCredentials: true,
});

axiosInstance.interceptors.response.use(
  (response) => {
    // The server rotates the access token from the refresh cookie and exposes
    // it through this header. Persist it so subsequent requests use a fresh token.
    const refreshedToken = response.headers['x-access-token'];
    if (refreshedToken) setStoredAccessToken(refreshedToken);

    return response;
  },
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    if (status === 401 && !requestUrl.includes('/refresh')) {
      clearStoredAccessToken();
      window.dispatchEvent(
        new CustomEvent('auth:unauthorized', {
          detail: {
            description:
              error.response?.data?.description ||
              'Your session has expired. Please log in again.',
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
