import Link from 'next/link';
import type { Book } from '@/lib/books';

interface BookCardProps {
  book: Book;
}

function authorName(author: Book['author']) {
  if (typeof author === 'string') return author || 'Unknown author';
  return (
    author.name ||
    [author.firstName, author.lastName].filter(Boolean).join(' ') ||
    'Unknown author'
  );
}

export function BookCard({ book }: BookCardProps) {
  return (
    <Link
      href={`/book/${encodeURIComponent(book.id)}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
    >
      <div className="flex aspect-4/3 items-end bg-linear-to-br from-slate-100 via-stone-100 to-amber-100 p-5">
        <div className="line-clamp-3 w-full border-l-2 border-slate-500 pl-3 text-lg font-semibold leading-snug text-slate-800">
          {book.title}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold text-slate-900 group-hover:underline">
          {book.title}
        </h3>
        <p className="line-clamp-1 text-sm text-slate-600">{authorName(book.author)}</p>
        {typeof book.price === 'number' && (
          <p className="mt-auto pt-2 text-sm font-medium text-slate-900">Price: {book.price}</p>
        )}
      </div>
    </Link>
  );
}
