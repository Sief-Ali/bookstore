import api from '@/lib/api';
import type { User } from '@/stores/useAuthStore';

function parseUser(value: unknown): User {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('_id' in value) ||
    typeof value._id !== 'string' ||
    !('username' in value) ||
    typeof value.username !== 'string' ||
    !('email' in value) ||
    typeof value.email !== 'string' ||
    !('isAdmin' in value) ||
    typeof value.isAdmin !== 'boolean'
  ) {
    throw new Error('The users API returned invalid profile data.');
  }

  return {
    id: value._id,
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

function getUser(payload: unknown): User {
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) {
    throw new Error('The users API returned an invalid response.');
  }
  return parseUser(payload.data);
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  isAdmin: boolean;
}

function parseSuccessfulUserResponse(payload: unknown, errorMessage: string): User {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('success' in payload) ||
    payload.success !== true ||
    !('data' in payload)
  ) {
    throw new Error(errorMessage);
  }
  return parseUser(payload.data);
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const { data } = await api.post<unknown>('/user', input);
  const user = parseSuccessfulUserResponse(data, 'The users API did not confirm account creation.');
  if (user.isAdmin !== input.isAdmin) {
    throw new Error('The created user role does not match the requested role.');
  }
  return user;
}

export async function updateUserAdminRole(id: string, isAdmin: boolean): Promise<User> {
  const { data } = await api.patch<unknown>(`/users/${encodeURIComponent(id)}/admin`, {
    isAdmin,
  });
  const user = parseSuccessfulUserResponse(data, 'The users API did not confirm the role update.');
  if (user.id !== id || user.isAdmin !== isAdmin) {
    throw new Error('The users API returned an unexpected user or admin role.');
  }
  return user;
}

export async function fetchUsers(): Promise<User[]> {
  const { data } = await api.get<unknown>('/users');
  if (
    typeof data !== 'object' ||
    data === null ||
    !('success' in data) ||
    data.success !== true ||
    !('data' in data) ||
    !Array.isArray(data.data)
  ) {
    throw new Error('The users API returned an invalid list response.');
  }
  return data.data.map(parseUser);
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${encodeURIComponent(id)}`);
}

export async function fetchUserById(id: string): Promise<User> {
  const { data } = await api.get<unknown>(`/users/${encodeURIComponent(id)}`);
  const user = getUser(data);
  if (user.id !== id) {
    throw new Error('The users API returned a different profile than requested.');
  }
  return user;
}

export async function updateUserProfile(
  id: string,
  profile: Pick<User, 'username' | 'email'>,
): Promise<User> {
  const { data } = await api.put<unknown>(`/users/${encodeURIComponent(id)}`, profile);
  const user = getUser(data);
  if (user.id !== id) {
    throw new Error('The users API updated a different profile than requested.');
  }
  return user;
}
