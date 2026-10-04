import type { Book } from '@/lib/books';
import { BookCard } from '@/components/books/BookCard';

interface BookshelfProps {
  books: Book[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

export function Bookshelf({
  books,
  loading = false,
  error = null,
  emptyMessage = 'No books found.',
}: BookshelfProps) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (loading && books.length === 0) {
    return (
      <div
        aria-label="Loading books"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
      >
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="aspect-4/3 animate-pulse bg-slate-100" />
            <div className="space-y-3 p-4">
              <div className="h-4 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (books.length === 0) {
    return <p className="text-sm text-slate-600">{emptyMessage}</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {books.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}
