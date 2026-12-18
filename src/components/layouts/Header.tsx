'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';
import { ThemeToggle } from '@/components/layouts/ThemeToggle';

export function Header() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, loading, logout } = useAuthStore();

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-slate-200 bg-white/90 px-4 py-3 text-slate-900 backdrop-blur-md sm:gap-4 sm:px-6">
      <Link href="/" className="shrink-0 text-lg font-semibold tracking-tight text-slate-900">
        Book Store
      </Link>
      <nav
        aria-label="Discover"
        className="order-3 flex w-full items-center justify-center gap-2 border-t border-slate-100 pt-2 sm:order-none sm:w-auto sm:justify-start sm:gap-2 sm:border-0 sm:pt-0"
      >
        <Link
          href="/discover/books"
          className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          Books
        </Link>
        <Link
          href="/discover/authors"
          className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          Authors
        </Link>
      </nav>
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <ThemeToggle />
        {!loading && isAuthenticated && (
          <Link
            href="/profile"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Profile
          </Link>
        )}
        {!loading && isAdmin && (
          <Link
            href="/admin"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Admin
          </Link>
        )}
        {!loading && isAuthenticated && (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5M21 12H9" />
            </svg>
            <span className="text-sm">Log out</span>
          </button>
        )}
      </div>
    </header>
  );
}
