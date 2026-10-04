import api from '@/lib/api';
import { authSession } from '@/stores/useAuthStore';

export interface Author {
  id: string;
  firstName: string;
  lastName: string;
  nationality: string;
  image: string;
}

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, { value: Author | AuthorsPage; expiresAt: number }>();
const inFlight = new Map<string, Promise<Author>>();
const listInFlight = new Map<string, Promise<AuthorsPage>>();

export interface AuthorsPage {
  authors: Author[];
  page: number;
  limit: number;
  total?: number;
  totalPages?: number;
}

export interface AuthorsQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface AuthorInput {
  firstName: string;
  lastName: string;
  nationality: string;
  image: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseAuthor(payload: unknown): Author {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('_id' in payload || 'id' in payload) ||
    !('firstName' in payload) ||
    typeof payload.firstName !== 'string' ||
    !('lastName' in payload) ||
    typeof payload.lastName !== 'string'
  ) {
    throw new Error('The authors API returned an invalid author.');
  }

  const id = '_id' in payload ? payload._id : payload.id;
  if (typeof id !== 'string') {
    throw new Error('The authors API returned an author without a valid ID.');
  }

  return {
    id,
    firstName: payload.firstName,
    lastName: payload.lastName,
    nationality:
      'nationality' in payload && typeof payload.nationality === 'string'
        ? payload.nationality
        : '',
    image:
      'image' in payload && typeof payload.image === 'string'
        ? payload.image
        : '',
  };
}

function findAuthorArray(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== 'object' || payload === null) return null;
  if ('authors' in payload && Array.isArray(payload.authors)) return payload.authors;
  if ('data' in payload) {
    if (Array.isArray(payload.data)) return payload.data;
    if (
      typeof payload.data === 'object' &&
      payload.data !== null &&
      'authors' in payload.data &&
      Array.isArray(payload.data.authors)
    ) {
      return payload.data.authors;
    }
  }
  return null;
}

function readNumber(payload: unknown, keys: string[]): number | undefined {
  if (!isRecord(payload)) return undefined;
  for (const key of keys) {
    if (typeof payload[key] === 'number') return payload[key];
  }
  return undefined;
}

export async function fetchAuthors({
  page = 1,
  limit = 7,
  search = '',
}: AuthorsQuery = {}): Promise<AuthorsPage> {
  const searchTerm = search.trim();
  const token = authSession.getToken();
  const key = JSON.stringify({ page, limit, search: searchTerm, token });
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value as AuthorsPage;
  }
  if (cached) cache.delete(key);

  const pending = listInFlight.get(key);
  if (pending) return pending;

  const request = api
    .get<unknown>('/authors', {
      params: {
        ...(searchTerm ? { search: searchTerm } : {}),
        page,
        limit,
      },
    })
    .then(({ data }) => {
      const items = findAuthorArray(data);
      if (!items) throw new Error('The authors API returned an invalid list response.');

      const metadata =
        typeof data === 'object' && data !== null && 'pagination' in data
          ? data.pagination
          : data;

      return {
        authors: items.map(parseAuthor),
        page: readNumber(metadata, ['page', 'currentPage']) ?? page,
        limit: readNumber(metadata, ['limit', 'perPage']) ?? limit,
        total: readNumber(metadata, ['total', 'totalAuthors', 'count']),
        totalPages: readNumber(metadata, ['totalPages', 'pages']),
      };
    })
    .then((result) => {
      cache.set(key, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
      return result;
    })
    .finally(() => listInFlight.delete(key));

  listInFlight.set(key, request);
  return request;
}

export async function fetchAuthorById(id: string): Promise<Author> {
  const key = JSON.stringify({ id, token: authSession.getToken() });
  const cached = cache.get(key);

  if (cached && cached.expiresAt > Date.now()) return cached.value as Author;
  if (cached) cache.delete(key);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = api
    .get<unknown>(`/authors/${encodeURIComponent(id)}`)
    .then(({ data }) => parseAuthor(data))
    .then((author) => {
      cache.set(key, { value: author, expiresAt: Date.now() + CACHE_TTL_MS });
      return author;
    })
    .finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}

export async function createAuthor(input: AuthorInput): Promise<Author> {
  const { data } = await api.post<unknown>('/authors', input);
  const value =
    typeof data === 'object' && data !== null && 'data' in data ? data.data : data;
  const author = parseAuthor(value);
  clearAuthorsCache();
  return author;
}

export async function updateAuthor(id: string, input: AuthorInput): Promise<Author> {
  const { data } = await api.put<unknown>(`/authors/${encodeURIComponent(id)}`, input);
  const value =
    typeof data === 'object' && data !== null && 'data' in data ? data.data : data;
  const author = parseAuthor(value);
  clearAuthorsCache();
  return author;
}

export async function deleteAuthor(id: string): Promise<void> {
  await api.delete(`/authors/${encodeURIComponent(id)}`);
  clearAuthorsCache();
}

export function clearAuthorsCache() {
  cache.clear();
}
