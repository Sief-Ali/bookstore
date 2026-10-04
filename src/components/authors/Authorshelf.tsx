import type { Author } from '@/lib/authors';
import { AuthorCard } from '@/components/authors/AuthorCard';

interface AuthorshelfProps {
  authors: Author[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
}

export function Authorshelf({
  authors,
  loading = false,
  error = null,
  emptyMessage = 'No authors found.',
}: AuthorshelfProps) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (loading && authors.length === 0) {
    return (
      <div aria-label="Loading authors" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="h-16 w-16 animate-pulse rounded-full bg-slate-100" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (authors.length === 0) return <p className="text-sm text-slate-600">{emptyMessage}</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {authors.map((author) => (
        <AuthorCard key={author.id} author={author} />
      ))}
    </div>
  );
}
