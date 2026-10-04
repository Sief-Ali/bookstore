'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Bookshelf } from '@/components/books/Bookshelf';
import { useAuthor } from '@/hooks/useAuthor';
import { useBooks } from '@/hooks/useBooks';

const BOOKS_PER_PAGE = 5;

function getAuthorImage(image: string): string | null {
  if (image.startsWith('/') && !image.startsWith('//')) return image;

  try {
    const parsed = new URL(image);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? image : null;
  } catch {
    return null;
  }
}

function AuthorProfile({ id }: { id: string }) {
  const { author, loading: authorLoading, error: authorError } = useAuthor(id);
  const [page, setPage] = useState(1);
  const {
    books,
    loading: booksLoading,
    error: booksError,
    refetch,
  } = useBooks({ authorId: id, page, limit: BOOKS_PER_PAGE });

  if (authorLoading) {
    return (
      <main aria-live="polite" className="flex flex-1 items-center justify-center bg-slate-50 p-8">
        <p className="text-slate-600">Loading author…</p>
      </main>
    );
  }

  if (authorError || !author) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 p-8">
        <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">
            {authorError ? 'Could not load author' : 'Author not found'}
          </h1>
          {authorError && (
            <p role="alert" className="mt-3 text-sm text-red-700">{authorError}</p>
          )}
          <Link href="/" className="mt-6 inline-block text-sm font-medium text-slate-700 underline">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const imageUrl = getAuthorImage(author.image);
  const initials = `${author.firstName.charAt(0)}${author.lastName.charAt(0)}`.toUpperCase();
  const hasNextPage = books.length === BOOKS_PER_PAGE;

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="w-full max-w-6xl">
        <section className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          {imageUrl ? (
            <div
              role="img"
              aria-label={`Portrait of ${author.firstName} ${author.lastName}`}
              className="h-32 w-32 shrink-0 rounded-full border border-slate-200 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${JSON.stringify(imageUrl)})` }}
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-slate-100 text-3xl font-semibold text-slate-600"
            >
              {initials}
            </div>
          )}
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Author</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              {author.firstName} {author.lastName}
            </h1>
            {author.nationality && <p className="mt-2 text-slate-600">{author.nationality}</p>}
          </div>
        </section>

        <section aria-labelledby="author-books-heading" className="mt-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="author-books-heading" className="text-2xl font-bold text-slate-900">
                Books by {author.firstName}
              </h2>
              <p className="mt-1 text-sm text-slate-600">Page {page}</p>
            </div>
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
          <Bookshelf
            books={books}
            loading={booksLoading}
            error={booksError}
            emptyMessage={page > 1 ? 'No more books by this author.' : 'This author has no books yet.'}
          />
          <nav aria-label="Author books pagination" className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1 || booksLoading}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span aria-current="page" className="text-sm text-slate-600">{page}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={!hasNextPage || booksLoading}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </section>
      </div>
    </main>
  );
}

export default function AuthorPage() {
  const params = useParams<{ id: string }>();
  return <AuthorProfile key={params.id} id={params.id} />;
}
