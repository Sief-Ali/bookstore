'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookshelf } from '@/components/books/Bookshelf';
import { Input } from '@/components/ui/input';
import { useBooks } from '@/hooks/useBooks';
import { useAuthStore } from '@/stores/useAuthStore';

const PAGE_SIZE = 7;

export default function DiscoverBooksPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuthStore();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const { books, totalPages, loading, error, refetch } = useBooks({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch,
  });
  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const hasNextPage = totalPages !== undefined ? page < totalPages : books.length === PAGE_SIZE;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Discover</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Books</h1>
        <p className="mt-2 text-slate-600">Search the collection by book title.</p>
      </header>

      <div className="mb-8 max-w-xl">
        <label htmlFor="book-search" className="mb-2 block text-sm font-medium text-slate-700">
          Search books
        </label>
        <Input
          id="book-search"
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Enter a book title"
          autoComplete="off"
        />
      </div>

      <Bookshelf
        books={books}
        loading={loading}
        error={error}
        emptyMessage={debouncedSearch ? 'No books match your search.' : 'No books found.'}
      />
      {error && (
        <button
          type="button"
          onClick={refetch}
          className="mt-4 text-sm font-medium text-slate-700 underline underline-offset-4"
        >
          Try again
        </button>
      )}

      <nav aria-label="Book results pages" className="mt-8 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1 || loading}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <span aria-live="polite" className="text-sm text-slate-600">
          Page {page}
        </span>
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          disabled={!hasNextPage || loading}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </main>
  );
}
