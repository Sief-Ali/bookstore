import axios from 'axios';
import { authSession } from '@/stores/useAuthStore';

const api = axios.create({
  baseURL: '/backend-api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = authSession.getToken();
  if (token) {
    config.headers['x-auth-token'] = token;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      typeof window !== 'undefined' &&
      axios.isAxiosError(error) &&
      error.response?.status === 401
    ) {
      const isAuthPath =
        window.location.pathname.startsWith('/login') ||
        window.location.pathname.startsWith('/register');

      if (!isAuthPath) {
        authSession.logout();
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  },
);

export default api;
