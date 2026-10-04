import Link from 'next/link';
import type { Author } from '@/lib/authors';

interface AuthorCardProps {
  author: Author;
}

function getAuthorImage(image: string): string | null {
  if (image.startsWith('/') && !image.startsWith('//')) return image;

  try {
    const parsed = new URL(image);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? image : null;
  } catch {
    return null;
  }
}

export function AuthorCard({ author }: AuthorCardProps) {
  const imageUrl = getAuthorImage(author.image);
  const name = `${author.firstName} ${author.lastName}`.trim();
  const initials = `${author.firstName.charAt(0)}${author.lastName.charAt(0)}`.toUpperCase();

  return (
    <Link
      href={`/author/${encodeURIComponent(author.id)}`}
      className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
    >
      {imageUrl ? (
        <div
          role="img"
          aria-label={`Portrait of ${name}`}
          className="h-16 w-16 shrink-0 rounded-full border border-slate-200 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${JSON.stringify(imageUrl)})` }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg font-semibold text-slate-600"
        >
          {initials || '?'}
        </div>
      )}
      <div className="min-w-0">
        <h3 className="truncate font-semibold text-slate-900 group-hover:underline">{name}</h3>
        {author.nationality && (
          <p className="mt-1 truncate text-sm text-slate-600">{author.nationality}</p>
        )}
      </div>
    </Link>
  );
}
