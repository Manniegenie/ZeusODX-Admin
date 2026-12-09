import axios from 'axios';
import { requestTwoFACode } from './twoFAPrompt';

const instance = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL, // Add this
  timeout: 30000, // Add timeout
  withCredentials: true, // Important for CORS with credentials
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor: Add auth token to all requests
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: step-up 2FA, then token expiry.
// The server answers an admin write without a recent 2FA code with
// 403 { requires2FA: true }: ask for a code and retry the same request with
// it (up to 3 tries, e.g. after a mistyped code). Pages that already send
// X-2FA-Token never hit this.
instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (error.response?.status === 403 && error.response.data?.requires2FA && config) {
      const tries = (config.__twoFATries || 0) + 1;
      if (tries <= 3) {
        try {
          const code = await requestTwoFACode();
          config.__twoFATries = tries;
          config.headers = { ...(config.headers || {}), 'X-2FA-Token': code };
          return instance(config);
        } catch {
          return Promise.reject(error); // cancelled
        }
      }
    }
    if (
      error.response &&
      ((error.response.status === 403 && error.response.data?.error === 'Forbidden: Invalid admin token.') ||
        (error.response.status === 401 && error.response.data?.error === 'Unauthorized: Admin account no longer active.'))
    ) {
      // Clear localStorage and redirect to login (no Redux import)
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default instance;