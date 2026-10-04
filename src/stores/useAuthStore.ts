'use client';

import { useEffect, useSyncExternalStore } from 'react';

export interface User {
  id: string;
  username: string;
  email: string;
  isAdmin: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
}

const TOKEN_KEY = 'bookstore_token';
const USER_KEY = 'bookstore_user';

const initialState: AuthState = {
  user: null,
  token: null,
  loading: true,
};

let state = initialState;
let initialized = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return initialState;
}

function notify(nextState: AuthState) {
  state = nextState;
  listeners.forEach((listener) => listener());
}

function parseUser(value: unknown): User | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('_id' in value || 'id' in value) ||
    !('username' in value) ||
    typeof value.username !== 'string' ||
    !('email' in value) ||
    typeof value.email !== 'string' ||
    !('isAdmin' in value) ||
    typeof value.isAdmin !== 'boolean'
  ) {
    return null;
  }

  const id = '_id' in value ? value._id : value.id;
  if (typeof id !== 'string') return null;

  return {
    id,
    username: value.username,
    email: value.email,
    isAdmin: value.isAdmin,
    ...('createdAt' in value && typeof value.createdAt === 'string'
      ? { createdAt: value.createdAt }
      : {}),
    ...('updatedAt' in value && typeof value.updatedAt === 'string'
      ? { updatedAt: value.updatedAt }
      : {}),
  };
}

function initialize() {
  if (initialized) return;
  initialized = true;

  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    const user = storedUser ? parseUser(JSON.parse(storedUser)) : null;

    if (token && user) {
      notify({ token, user, loading: false });
      return;
    }

    if (token || storedUser) {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    }
    notify({ token: null, user: null, loading: false });
  } catch (error) {
    console.error('Unable to restore the saved BookStore session.', error);
    notify({ token: null, user: null, loading: false });
  }
}

function login(token: string, user: User) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  notify({ token, user, loading: false });
}

function logout() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  notify({ token: null, user: null, loading: false });
}

function updateUser(user: User) {
  if (!state.token) {
    throw new Error('Cannot update a user without an active session.');
  }

  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  notify({ token: state.token, user, loading: false });
}

function syncFromStorage(event: StorageEvent) {
  if (event.key !== TOKEN_KEY && event.key !== USER_KEY && event.key !== null) {
    return;
  }

  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    const user = storedUser ? parseUser(JSON.parse(storedUser)) : null;

    if (token && user) {
      notify({ token, user, loading: false });
      return;
    }

    notify({ token: null, user: null, loading: false });
  } catch (error) {
    console.error('Unable to sync the BookStore session across tabs.', error);
    notify({ token: null, user: null, loading: false });
  }
}

export const authSession = {
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    initialize();
    return state.token;
  },
  login,
  logout,
  updateUser,
};

export function useAuthStore() {
  const auth = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    initialize();
    window.addEventListener('storage', syncFromStorage);
    return () => window.removeEventListener('storage', syncFromStorage);
  }, []);

  return {
    ...auth,
    isAuthenticated: Boolean(auth.token),
    isAdmin: auth.user?.isAdmin ?? false,
    login,
    logout,
    updateUser,
  };
}
