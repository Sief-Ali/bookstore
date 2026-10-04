'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useBook } from '@/hooks/useBook';

function authorName(author: string | { firstName?: string; lastName?: string; name?: string }) {
  if (typeof author === 'string') return author || 'Unknown author';
  return (
    author.name ||
    [author.firstName, author.lastName].filter(Boolean).join(' ') ||
    'Unknown author'
  );
}

export default function BookPage() {
  const params = useParams<{ id: string }>();
  const { book, loading, error } = useBook(params.id);

  if (loading) {
    return (
      <main aria-live="polite" className="flex flex-1 items-center justify-center bg-slate-50 p-8">
        <p className="text-slate-600">Loading book…</p>
      </main>
    );
  }

  if (error || !book) {
    return (
      <main className="flex flex-1 items-center justify-center bg-slate-50 p-8">
        <div className="max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">
            {error ? 'Could not load book' : 'Book not found'}
          </h1>
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          <Link href="/" className="mt-6 inline-block text-sm font-medium text-slate-700 underline">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  const populatedAuthor = typeof book.author === 'string' ? null : book.author;
  const name = authorName(book.author);

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <article className="grid h-fit w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[minmax(260px,0.8fr)_1.2fr]">
        <div className="flex min-h-80 items-end bg-linear-to-br from-slate-100 via-stone-100 to-amber-100 p-8">
          <div className="border-l-4 border-slate-500 pl-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              {book.cover || 'Book'}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight text-slate-900">
              {book.title}
            </h1>
          </div>
        </div>
        <div className="flex flex-col p-6 sm:p-10">
          <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Book details</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">{book.title}</h2>
          <p className="mt-2 text-slate-600">
            By{' '}
            {populatedAuthor?.id ? (
              <Link
                href={`/author/${encodeURIComponent(populatedAuthor.id)}`}
                className="font-medium text-slate-900 underline underline-offset-4 hover:text-slate-600"
              >
                {name}
              </Link>
            ) : (
              <span className="font-medium text-slate-900">{name}</span>
            )}
          </p>
          {typeof book.price === 'number' && (
            <p className="mt-6 text-xl font-semibold text-slate-900">Price: {book.price}</p>
          )}
          {book.description && (
            <section className="mt-8 border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">About this book</h3>
              <p className="mt-2 whitespace-pre-line leading-7 text-slate-600">
                {book.description}
              </p>
            </section>
          )}
          <Link href="/" className="mt-auto pt-8 text-sm font-medium text-slate-700 underline underline-offset-4">
            Back to home
          </Link>
        </div>
      </article>
    </main>
  );
}
