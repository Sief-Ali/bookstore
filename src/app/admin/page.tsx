'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { AdminModal } from '@/components/admin/AdminModal';
import { useAuthors } from '@/hooks/useAuthors';
import { useBooks } from '@/hooks/useBooks';
import {
  createAuthor,
  deleteAuthor,
  updateAuthor,
  type Author,
  type AuthorInput,
} from '@/lib/authors';
import {
  createBook,
  deleteBook,
  updateBook,
  type Book,
  type BookInput,
} from '@/lib/books';
import { createUser, deleteUser, fetchUsers, updateUserAdminRole } from '@/lib/users';
import { useAuthStore, type User } from '@/stores/useAuthStore';

type Section = 'overview' | 'books' | 'authors' | 'users';

type Editor =
  | { type: 'book'; item: Book | null }
  | { type: 'author'; item: Author | null }
  | null;

type DeleteTarget =
  | { type: 'book'; item: Book }
  | { type: 'author'; item: Author }
  | { type: 'user'; item: User }
  | null;

interface RoleChangeTarget {
  user: User;
  isAdmin: boolean;
}

const PAGE_SIZE = 7;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const payload: unknown = error.response?.data;
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload &&
      typeof payload.message === 'string'
    ) {
      return payload.message;
    }
  }
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function authorName(author: Book['author']): string {
  if (typeof author === 'string') return author || 'Unknown author';
  return author.name || [author.firstName, author.lastName].filter(Boolean).join(' ') || 'Unknown author';
}

function actionButtonClass(variant: 'primary' | 'secondary' | 'danger' = 'secondary') {
  const base =
    'inline-flex min-h-10 items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  if (variant === 'primary') return `${base} bg-slate-900 text-white hover:bg-slate-800`;
  if (variant === 'danger') return `${base} border border-red-200 text-red-700 hover:bg-red-50`;
  return `${base} border border-slate-200 bg-white text-slate-700 hover:bg-slate-100`;
}

function TextField({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <input
        className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:opacity-60"
        {...props}
      />
    </label>
  );
}

function SelectField({
  label,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <select
        className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:opacity-60"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

function TextAreaField({
  label,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <textarea
        className="min-h-28 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:opacity-60"
        {...props}
      />
    </label>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, loading: authLoading } = useAuthStore();
  const [section, setSection] = useState<Section>('overview');
  const [bookPage, setBookPage] = useState(1);
  const [authorPage, setAuthorPage] = useState(1);
  const {
    books,
    totalPages: bookTotalPages,
    loading: booksLoading,
    error: booksError,
    refetch: refetchBooks,
  } = useBooks({ page: bookPage, limit: PAGE_SIZE });
  const {
    authors,
    totalPages: authorTotalPages,
    loading: authorsLoading,
    error: authorsError,
    refetch: refetchAuthors,
  } = useAuthors({ page: authorPage, limit: PAGE_SIZE });
  const { authors: authorOptions } = useAuthors({ page: 1, limit: 100 });
  const [usersState, setUsersState] = useState<{
    requestId: number;
    users: User[];
    error: string | null;
  }>({ requestId: -1, users: [], error: null });
  const [usersReload, setUsersReload] = useState(0);
  const users = usersState.users;
  const usersError = usersState.requestId === usersReload ? usersState.error : null;
  const usersLoading = usersState.requestId !== usersReload;
  const [editor, setEditor] = useState<Editor>(null);
  const [userCreateOpen, setUserCreateOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    password: '',
    isAdmin: false,
  });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [roleChangeTarget, setRoleChangeTarget] = useState<RoleChangeTarget | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [bookForm, setBookForm] = useState<BookInput>({
    title: '',
    author: '',
    description: '',
    price: 1,
    cover: 'soft cover',
  });
  const [authorForm, setAuthorForm] = useState<AuthorInput>({
    firstName: '',
    lastName: '',
    nationality: '',
    image: 'default.png',
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
    else if (!authLoading && isAuthenticated && !isAdmin) router.replace('/');
  }, [authLoading, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (
      authLoading ||
      !isAdmin ||
      usersState.requestId === usersReload
    ) return;
    let active = true;

    fetchUsers()
      .then((result) => {
        if (active) setUsersState({ requestId: usersReload, users: result, error: null });
      })
      .catch((error: unknown) => {
        if (active) {
          setUsersState({
            requestId: usersReload,
            users: [],
            error: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAdmin, usersReload, usersState.requestId]);

  const closeEditor = useCallback(() => {
    setEditor(null);
    setMutationError(null);
  }, []);

  if (authLoading || !isAuthenticated || !isAdmin) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <p role="status" className="text-sm text-slate-600">Checking administrator access…</p>
      </main>
    );
  }

  function startCreate(type: 'book' | 'author') {
    setMutationError(null);
    if (type === 'book') {
      setBookForm({ title: '', author: '', description: '', price: 1, cover: 'soft cover' });
      setEditor({ type, item: null });
    } else {
      setAuthorForm({ firstName: '', lastName: '', nationality: '', image: 'default.png' });
      setEditor({ type, item: null });
    }
  }

  function openUserCreate() {
    setMutationError(null);
    setUserForm({ username: '', email: '', password: '', isAdmin: false });
    setUserCreateOpen(true);
  }

  function closeUserCreate() {
    if (saving) return;
    setUserCreateOpen(false);
    setUserForm({ username: '', email: '', password: '', isAdmin: false });
    setMutationError(null);
  }

  function startEdit(item: Book | Author) {
    setMutationError(null);
    if ('title' in item) {
      const authorId = typeof item.author === 'string' ? '' : item.author.id ?? '';
      setBookForm({
        title: item.title,
        author: authorId,
        description: item.description ?? '',
        price: item.price ?? 1,
        cover: item.cover === 'hard cover' ? 'hard cover' : 'soft cover',
      });
      setEditor({ type: 'book', item });
    } else {
      setAuthorForm({
        firstName: item.firstName,
        lastName: item.lastName,
        nationality: item.nationality,
        image: item.image || 'default.png',
      });
      setEditor({ type: 'author', item });
    }
  }

  async function handleBookSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || editor.type !== 'book') return;
    setSaving(true);
    setMutationError(null);
    try {
      const input = { ...bookForm, title: bookForm.title.trim(), description: bookForm.description.trim() };
      if (editor.item) await updateBook(editor.item.id, input);
      else await createBook(input);
      closeEditor();
      refetchBooks();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleAuthorSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || editor.type !== 'author') return;
    setSaving(true);
    setMutationError(null);
    try {
      const input = {
        firstName: authorForm.firstName.trim(),
        lastName: authorForm.lastName.trim(),
        nationality: authorForm.nationality.trim(),
        image: authorForm.image.trim() || 'default.png',
      };
      if (editor.item) await updateAuthor(editor.item.id, input);
      else await createAuthor(input);
      closeEditor();
      refetchAuthors();
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleUserCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMutationError(null);
    try {
      const createdUser = await createUser({
        username: userForm.username.trim(),
        email: userForm.email.trim(),
        password: userForm.password,
        isAdmin: userForm.isAdmin,
      });
      setUsersState((current) => ({
        ...current,
        users: [...current.users, createdUser],
      }));
      setUserCreateOpen(false);
      setUserForm({ username: '', email: '', password: '', isAdmin: false });
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange() {
    if (!roleChangeTarget) return;
    setSaving(true);
    setMutationError(null);
    try {
      const updatedUser = await updateUserAdminRole(
        roleChangeTarget.user.id,
        roleChangeTarget.isAdmin,
      );
      setUsersState((current) => ({
        ...current,
        users: current.users.map((item) =>
          item.id === updatedUser.id
            ? updatedUser
            : item,
        ),
      }));
      setRoleChangeTarget(null);
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setMutationError(null);
    try {
      if (deleteTarget.type === 'book') {
        await deleteBook(deleteTarget.item.id);
        refetchBooks();
      } else if (deleteTarget.type === 'author') {
        await deleteAuthor(deleteTarget.item.id);
        refetchAuthors();
      } else {
        await deleteUser(deleteTarget.item.id);
        setUsersState((current) => ({
          ...current,
          users: current.users.filter((item) => item.id !== deleteTarget.item.id),
        }));
      }
      setDeleteTarget(null);
    } catch (error: unknown) {
      setMutationError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  const bookHasNext = bookTotalPages !== undefined ? bookPage < bookTotalPages : books.length === PAGE_SIZE;
  const authorHasNext =
    authorTotalPages !== undefined ? authorPage < authorTotalPages : authors.length === PAGE_SIZE;

  const sections: { id: Section; label: string; count: number | null }[] = [
    { id: 'overview', label: 'Overview', count: null },
    { id: 'books', label: 'Books', count: books.length },
    { id: 'authors', label: 'Authors', count: authors.length },
    { id: 'users', label: 'Users', count: users.length },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Administration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">Manage the catalog and user accounts.</p>
        </div>
        <p className="text-sm text-slate-500">Signed in as {user?.username}</p>
      </header>

      <nav aria-label="Dashboard sections" className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {sections.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            aria-current={section === item.id ? 'page' : undefined}
            className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${
              section === item.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {item.label}
            {item.id !== 'overview' && (
              <span className="ml-2 text-xs opacity-70">{item.id === 'users' && usersLoading ? '…' : item.count}</span>
            )}
          </button>
        ))}
      </nav>

      {section === 'overview' && (
        <section>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { id: 'books' as const, label: 'Books', count: books.length, detail: 'Manage titles and catalog details.' },
              { id: 'authors' as const, label: 'Authors', count: authors.length, detail: 'Manage author profiles.' },
              {
                id: 'users' as const,
                label: 'Users',
                count: usersLoading ? '…' : usersError ? '!' : users.length,
                detail: usersError ? 'Could not load users.' : 'Review accounts and remove users.',
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow"
              >
                <span className="text-sm font-medium text-slate-500">{item.label}</span>
                <span className="mt-2 block text-3xl font-semibold text-slate-900">
                  {item.count ?? '—'}
                </span>
                <span className="mt-2 block text-sm text-slate-600">{item.detail}</span>
              </button>
            ))}
          </div>
          {usersError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              <p role="alert">{usersError}</p>
              <button
                type="button"
                className="font-medium underline underline-offset-4"
                onClick={() => setUsersReload((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          )}
          <p className="mt-5 text-sm text-slate-500">
            Catalog counts show the currently loaded page. The user count includes all accounts.
          </p>
        </section>
      )}

      {section === 'books' && (
        <section aria-labelledby="admin-books-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="admin-books-heading" className="text-xl font-semibold text-slate-900">Books</h2>
              <p className="mt-1 text-sm text-slate-600">Page {bookPage}</p>
            </div>
            <button type="button" className={actionButtonClass('primary')} onClick={() => startCreate('book')}>
              Add book
            </button>
          </div>
          {booksError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              <p role="alert">{booksError}</p>
              <button type="button" className="font-medium underline underline-offset-4" onClick={refetchBooks}>Try again</button>
            </div>
          )}
          {booksLoading ? (
            <p role="status" className="py-8 text-center text-sm text-slate-500">Loading books…</p>
          ) : books.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">No books found.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {books.map((book) => (
                <li key={book.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{book.title}</p>
                    <p className="mt-1 truncate text-sm text-slate-600">{authorName(book.author)} · {book.cover || 'No cover type'}</p>
                    {typeof book.price === 'number' && <p className="mt-1 text-xs text-slate-500">Price: {book.price}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" className={actionButtonClass()} onClick={() => startEdit(book)}>Edit</button>
                    <button type="button" className={actionButtonClass('danger')} onClick={() => { setMutationError(null); setDeleteTarget({ type: 'book', item: book }); }}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={bookPage} loading={booksLoading} hasNext={bookHasNext} onChange={setBookPage} label="Book pages" />
        </section>
      )}

      {section === 'authors' && (
        <section aria-labelledby="admin-authors-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="admin-authors-heading" className="text-xl font-semibold text-slate-900">Authors</h2>
              <p className="mt-1 text-sm text-slate-600">Page {authorPage}</p>
            </div>
            <button type="button" className={actionButtonClass('primary')} onClick={() => startCreate('author')}>
              Add author
            </button>
          </div>
          {authorsError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
              <p role="alert">{authorsError}</p>
              <button type="button" className="font-medium underline underline-offset-4" onClick={refetchAuthors}>Try again</button>
            </div>
          )}
          {authorsLoading ? (
            <p role="status" className="py-8 text-center text-sm text-slate-500">Loading authors…</p>
          ) : authors.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">No authors found.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {authors.map((author) => (
                <li key={author.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{author.firstName} {author.lastName}</p>
                    <p className="mt-1 truncate text-sm text-slate-600">{author.nationality || 'Nationality not set'}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{author.image || 'default.png'}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" className={actionButtonClass()} onClick={() => startEdit(author)}>Edit</button>
                    <button type="button" className={actionButtonClass('danger')} onClick={() => { setMutationError(null); setDeleteTarget({ type: 'author', item: author }); }}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={authorPage} loading={authorsLoading} hasNext={authorHasNext} onChange={setAuthorPage} label="Author pages" />
        </section>
      )}

      {section === 'users' && (
        <section aria-labelledby="admin-users-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="admin-users-heading" className="text-xl font-semibold text-slate-900">Users</h2>
              <p className="mt-1 text-sm text-slate-600">Create accounts, change administrator access, and delete users. Passwords are never displayed.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className={actionButtonClass('primary')} onClick={openUserCreate}>
                Add user
              </button>
              <button
                type="button"
                className={actionButtonClass()}
                onClick={() => setUsersReload((value) => value + 1)}
                disabled={usersLoading}
              >
                Refresh
              </button>
            </div>
          </div>
          {usersError && <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{usersError}</p>}
          {usersLoading ? (
            <p role="status" className="py-8 text-center text-sm text-slate-500">Loading users…</p>
          ) : users.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">No users found.</p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {users.map((item) => (
                <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{item.username}</p>
                    <p className="mt-1 truncate text-sm text-slate-600">{item.email}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.isAdmin ? 'Administrator' : 'Member'}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {item.id === user?.id ? (
                      <span className="self-center text-sm text-slate-500">Current account</span>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={actionButtonClass()}
                          onClick={() => {
                            setMutationError(null);
                            setRoleChangeTarget({ user: item, isAdmin: !item.isAdmin });
                          }}
                        >
                          {item.isAdmin ? 'Demote' : 'Promote'}
                        </button>
                        <button
                          type="button"
                          className={actionButtonClass('danger')}
                          onClick={() => { setMutationError(null); setDeleteTarget({ type: 'user', item }); }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {userCreateOpen && (
        <AdminModal
          title="Add user"
          description="Create a member account or grant administrator access. The password is sent only to the registration endpoint and is never listed."
          onClose={closeUserCreate}
        >
          <form className="space-y-4" onSubmit={handleUserCreate}>
            <TextField
              label="Username"
              value={userForm.username}
              onChange={(event) => setUserForm({ ...userForm, username: event.target.value })}
              minLength={3}
              maxLength={30}
              pattern="[-A-Za-z0-9_]+"
              title="Use 3–30 letters, numbers, underscores, or hyphens."
              autoComplete="username"
              required
              autoFocus
              disabled={saving}
            />
            <TextField
              label="Email"
              type="email"
              value={userForm.email}
              onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
              autoComplete="email"
              required
              disabled={saving}
            />
            <TextField
              label="Temporary password"
              type="password"
              value={userForm.password}
              onChange={(event) => setUserForm({ ...userForm, password: event.target.value })}
              minLength={8}
              pattern="(?=.*[A-Za-z])(?=.*\d).{8,}"
              title="Use at least 8 characters, including a letter and a number."
              autoComplete="new-password"
              required
              disabled={saving}
            />
            <SelectField
              label="Role"
              value={userForm.isAdmin ? 'admin' : 'member'}
              onChange={(event) =>
                setUserForm({ ...userForm, isAdmin: event.target.value === 'admin' })
              }
              disabled={saving}
            >
              <option value="member">Member</option>
              <option value="admin">Administrator</option>
            </SelectField>
            {mutationError && (
              <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {mutationError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button type="button" className={actionButtonClass()} onClick={closeUserCreate} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className={actionButtonClass('primary')} disabled={saving}>
                {saving ? 'Creating…' : 'Create account'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {roleChangeTarget && (
        <AdminModal
          title={`${roleChangeTarget.isAdmin ? 'Promote' : 'Demote'} user?`}
          description={
            roleChangeTarget.isAdmin
              ? `Grant administrator access to ${roleChangeTarget.user.username}? They will be able to manage the catalog and user accounts.`
              : `Remove administrator access from ${roleChangeTarget.user.username}?`
          }
          onClose={() => { if (!saving) { setRoleChangeTarget(null); setMutationError(null); } }}
        >
          {mutationError && (
            <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
              {mutationError}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={actionButtonClass()}
              onClick={() => { setRoleChangeTarget(null); setMutationError(null); }}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className={actionButtonClass('primary')}
              onClick={handleRoleChange}
              disabled={saving}
            >
              {saving ? 'Updating…' : `Yes, ${roleChangeTarget.isAdmin ? 'promote' : 'demote'}`}
            </button>
          </div>
        </AdminModal>
      )}

      {editor?.type === 'book' && (
        <AdminModal
          title={editor.item ? 'Edit book' : 'Add book'}
          description="Book details are validated by the API before they are saved."
          onClose={closeEditor}
        >
          <form className="space-y-4" onSubmit={handleBookSubmit}>
            <TextField label="Title" value={bookForm.title} onChange={(event) => setBookForm({ ...bookForm, title: event.target.value })} minLength={3} maxLength={100} required autoFocus disabled={saving} />
            <SelectField label="Author" value={bookForm.author} onChange={(event) => setBookForm({ ...bookForm, author: event.target.value })} required disabled={saving}>
              <option value="">Choose an author</option>
              {authorOptions.map((author) => (
                <option key={author.id} value={author.id}>{author.firstName} {author.lastName}</option>
              ))}
            </SelectField>
            {authorOptions.length === 0 && <p className="text-xs text-slate-500">No authors loaded. Add an author before creating a book.</p>}
            <TextAreaField label="Description" value={bookForm.description} onChange={(event) => setBookForm({ ...bookForm, description: event.target.value })} minLength={10} maxLength={500} required disabled={saving} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Price" type="number" value={bookForm.price} onChange={(event) => setBookForm({ ...bookForm, price: Number(event.target.value) })} min={0.01} step="0.01" required disabled={saving} />
              <SelectField label="Cover" value={bookForm.cover} onChange={(event) => setBookForm({ ...bookForm, cover: event.target.value as BookInput['cover'] })} disabled={saving}>
                <option value="soft cover">Soft cover</option>
                <option value="hard cover">Hard cover</option>
              </SelectField>
            </div>
            {mutationError && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{mutationError}</p>}
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button type="button" className={actionButtonClass()} onClick={closeEditor} disabled={saving}>Cancel</button>
              <button type="submit" className={actionButtonClass('primary')} disabled={saving || authorOptions.length === 0}>{saving ? 'Saving…' : 'Save book'}</button>
            </div>
          </form>
        </AdminModal>
      )}

      {editor?.type === 'author' && (
        <AdminModal
          title={editor.item ? 'Edit author' : 'Add author'}
          description="Add an author profile to the catalog."
          onClose={closeEditor}
        >
          <form className="space-y-4" onSubmit={handleAuthorSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="First name" value={authorForm.firstName} onChange={(event) => setAuthorForm({ ...authorForm, firstName: event.target.value })} minLength={2} maxLength={50} required autoFocus disabled={saving} />
              <TextField label="Last name" value={authorForm.lastName} onChange={(event) => setAuthorForm({ ...authorForm, lastName: event.target.value })} minLength={2} maxLength={50} required disabled={saving} />
            </div>
            <TextField label="Nationality" value={authorForm.nationality} onChange={(event) => setAuthorForm({ ...authorForm, nationality: event.target.value })} minLength={3} maxLength={50} required disabled={saving} />
            <TextField label="Image URL or default.png" value={authorForm.image} onChange={(event) => setAuthorForm({ ...authorForm, image: event.target.value })} required disabled={saving} />
            {mutationError && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{mutationError}</p>}
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button type="button" className={actionButtonClass()} onClick={closeEditor} disabled={saving}>Cancel</button>
              <button type="submit" className={actionButtonClass('primary')} disabled={saving}>{saving ? 'Saving…' : 'Save author'}</button>
            </div>
          </form>
        </AdminModal>
      )}

      {deleteTarget && (
        <AdminModal
          title={`Delete ${deleteTarget.type}?`}
          description={`This will permanently delete ${
            deleteTarget.type === 'book'
              ? `“${deleteTarget.item.title}”`
              : deleteTarget.type === 'author'
                ? `${deleteTarget.item.firstName} ${deleteTarget.item.lastName}`
                : `the account for ${deleteTarget.item.username}`
          }. This action cannot be undone.`}
          onClose={() => { if (!deleting) setDeleteTarget(null); }}
        >
          {mutationError && <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{mutationError}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className={actionButtonClass()} onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            <button type="button" className={actionButtonClass('danger')} onClick={handleDelete} disabled={deleting}>{deleting ? 'Deleting…' : 'Yes, delete'}</button>
          </div>
        </AdminModal>
      )}
    </main>
  );
}

function Pagination({
  page,
  loading,
  hasNext,
  onChange,
  label,
}: {
  page: number;
  loading: boolean;
  hasNext: boolean;
  onChange: (page: number) => void;
  label: string;
}) {
  return (
    <nav aria-label={label} className="mt-5 flex items-center justify-between gap-3">
      <button
        type="button"
        className={actionButtonClass()}
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page <= 1 || loading}
      >
        Previous
      </button>
      <span aria-live="polite" className="text-sm text-slate-600">Page {page}</span>
      <button
        type="button"
        className={actionButtonClass()}
        onClick={() => onChange(page + 1)}
        disabled={!hasNext || loading}
      >
        Next
      </button>
    </nav>
  );
}
