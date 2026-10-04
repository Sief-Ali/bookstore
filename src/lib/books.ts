import api from '@/lib/api';
import { authSession } from '@/stores/useAuthStore';

export interface Book {
  id: string;
  title: string;
  author: string | BookAuthor;
  description?: string;
  price?: number;
  cover?: string;
}

export interface BookAuthor {
  id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

export interface BookQuery {
  page?: number;
  limit?: number;
  search?: string;
  authorId?: string;
}

export interface BookInput {
  title: string;
  author: string;
  description: string;
  price: number;
  cover: 'soft cover' | 'hard cover';
}

export interface BooksPage {
  books: Book[];
  page: number;
  limit: number;
  total?: number;
  totalPages?: number;
}

const CACHE_TTL_MS = 30_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getCacheKey(endpoint: string, params: Record<string, string | number>) {
  return JSON.stringify({
    endpoint,
    params,
    token: authSession.getToken(),
  });
}

async function cachedRequest<T>(key: string, request: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value as T;
  }
  if (cached) cache.delete(key);

  const pending = inFlight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = request()
    .then((value) => {
      cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
      return value;
    })
    .finally(() => inFlight.delete(key));

  inFlight.set(key, promise);
  return promise;
}

function parseAuthor(value: unknown): string | BookAuthor {
  if (typeof value === 'string') return value;
  if (typeof value !== 'object' || value === null) return '';

  const author: BookAuthor = {};
  if ('_id' in value && typeof value._id === 'string') author.id = value._id;
  if ('id' in value && typeof value.id === 'string') author.id = value.id;
  if ('firstName' in value && typeof value.firstName === 'string') {
    author.firstName = value.firstName;
  }
  if ('lastName' in value && typeof value.lastName === 'string') {
    author.lastName = value.lastName;
  }
  if ('name' in value && typeof value.name === 'string') author.name = value.name;
  return author;
}

function parseBook(value: unknown): Book {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('_id' in value || 'id' in value) ||
    !('title' in value) ||
    typeof value.title !== 'string'
  ) {
    throw new Error('The books API returned an invalid book.');
  }

  const id = '_id' in value ? value._id : value.id;
  if (typeof id !== 'string') {
    throw new Error('The books API returned a book without a valid ID.');
  }

  const book: Book = {
    id,
    title: value.title,
    author: 'author' in value ? parseAuthor(value.author) : '',
  };

  if ('description' in value && typeof value.description === 'string') {
    book.description = value.description;
  }
  if ('price' in value && typeof value.price === 'number') {
    book.price = value.price;
  }
  if ('cover' in value && typeof value.cover === 'string') {
    book.cover = value.cover;
  }

  return book;
}

function findBookArray(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (typeof payload !== 'object' || payload === null) return null;

  if ('books' in payload && Array.isArray(payload.books)) return payload.books;
  if ('data' in payload) {
    if (Array.isArray(payload.data)) return payload.data;
    if (typeof payload.data === 'object' && payload.data !== null) {
      if ('books' in payload.data && Array.isArray(payload.data.books)) {
        return payload.data.books;
      }
    }
  }

  return null;
}

function readNumber(source: unknown, keys: string[]): number | undefined {
  if (!isRecord(source)) return undefined;
  for (const key of keys) {
    if (typeof source[key] === 'number') return source[key];
  }
  return undefined;
}

function normalizePage(payload: unknown, page: number, limit: number): BooksPage {
  const items = findBookArray(payload);
  if (!items) {
    throw new Error('The books API returned an invalid list response.');
  }

  const metadata =
    typeof payload === 'object' && payload !== null && 'pagination' in payload
      ? payload.pagination
      : payload;

  return {
    books: items.map(parseBook),
    page: readNumber(metadata, ['page', 'currentPage']) ?? page,
    limit: readNumber(metadata, ['limit', 'perPage']) ?? limit,
    total: readNumber(metadata, ['total', 'totalBooks', 'count']),
    totalPages: readNumber(metadata, ['totalPages', 'pages']),
  };
}

export async function fetchBooks(query: BookQuery = {}): Promise<BooksPage> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 7;
  const search = query.search?.trim();
  const params: Record<string, string | number> = {
    ...(search ? { search } : {}),
    page,
    limit,
  };

  const endpoint = query.authorId
    ? `/books/author/${encodeURIComponent(query.authorId)}`
    : '/books';
  const key = getCacheKey(endpoint, params);

  return cachedRequest(key, async () => {
    const response = await api.get<unknown>(endpoint, { params });
    return normalizePage(response.data, page, limit);
  });
}

export async function fetchBookById(id: string): Promise<Book> {
  const endpoint = `/books/${encodeURIComponent(id)}`;
  const key = getCacheKey(endpoint, {});

  return cachedRequest(key, async () => {
    const response = await api.get<unknown>(endpoint);
    const payload = response.data;
    const value =
      typeof payload === 'object' && payload !== null && 'book' in payload
        ? payload.book
        : payload;
    return parseBook(value);
  });
}

export async function createBook(input: BookInput): Promise<Book> {
  const response = await api.post<unknown>('/books', input);
  const payload = response.data;
  const value =
    typeof payload === 'object' && payload !== null && 'data' in payload
      ? payload.data
      : payload;
  const book = parseBook(value);
  clearBooksCache();
  return book;
}

export async function updateBook(id: string, input: BookInput): Promise<Book> {
  const response = await api.put<unknown>(`/books/${encodeURIComponent(id)}`, input);
  const payload = response.data;
  const value =
    typeof payload === 'object' && payload !== null && 'data' in payload
      ? payload.data
      : payload;
  const book = parseBook(value);
  clearBooksCache();
  return book;
}

export async function deleteBook(id: string): Promise<void> {
  await api.delete(`/books/${encodeURIComponent(id)}`);
  clearBooksCache();
}

export function fetchBooksByAuthor(
  authorId: string,
  query: Omit<BookQuery, 'authorId'> = {},
): Promise<BooksPage> {
  return fetchBooks({ ...query, authorId });
}

export function clearBooksCache() {
  cache.clear();
}
