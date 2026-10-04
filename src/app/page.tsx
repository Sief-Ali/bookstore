'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBooks } from '@/hooks/useBooks';
import { Bookshelf } from '@/components/books/Bookshelf';
import { useAuthors } from '@/hooks/useAuthors';
import { Authorshelf } from '@/components/authors/Authorshelf';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, loading, user } = useAuthStore();
  const {
    books,
    loading: booksLoading,
    error: booksError,
    refetch,
  } = useBooks({ page: 1, limit: 5 });
  const {
    authors,
    loading: authorsLoading,
    error: authorsError,
    refetch: refetchAuthors,
  } = useAuthors({ page: 1, limit: 5 });

  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace('/login');
  }, [isAuthenticated, loading, router]);

  return (
    <div className="flex min-h-full w-full flex-1 flex-col items-center justify-start bg-zinc-50 font-sans">
      <section className="flex min-h-[24vh] w-full flex-col justify-center bg-white px-4 py-12 sm:min-h-[30vh] sm:px-8 sm:py-16 md:px-16 md:py-20">
        <h1 className="max-w-5xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
          Welcome to our Book Store{user ? `, ${user.username}` : ''}!
        </h1>
      </section>
      <div className="flex w-full flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-12 sm:items-start sm:px-8 sm:py-16 md:px-16 md:py-20">
        <h2 className="max-w-5xl text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
          Explore our collection of books and find your next favorite read!
        </h2>
        <section aria-labelledby="featured-books-heading" className="mt-10 w-full">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h3 id="featured-books-heading" className="text-2xl font-bold text-slate-900">
              Featured books
            </h3>
            {booksError && (
              <button
                type="button"
                onClick={refetch}
                className="text-sm font-medium text-slate-700 underline underline-offset-4"
              >
                Try again
              </button>
            )}
          </div>
          <Bookshelf books={books} loading={booksLoading} error={booksError} />
        </section>
        <section aria-labelledby="featured-authors-heading" className="mt-14 w-full">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h3 id="featured-authors-heading" className="text-2xl font-bold text-slate-900">
                Featured authors
              </h3>
              <p className="mt-1 text-sm text-slate-600">Discover the people behind the books.</p>
            </div>
            {authorsError && (
              <button
                type="button"
                onClick={refetchAuthors}
                className="text-sm font-medium text-slate-700 underline underline-offset-4"
              >
                Try again
              </button>
            )}
          </div>
          <Authorshelf authors={authors} loading={authorsLoading} error={authorsError} />
        </section>
      </div>
    </div>
  );
}
