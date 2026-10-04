'use client';

import { useState, type FormEvent } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore, type User } from '@/stores/useAuthStore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';

function getRegistrationResult(payload: unknown): { token: string; user: User } | null {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('success' in payload) ||
    payload.success !== true ||
    !('token' in payload) ||
    typeof payload.token !== 'string' ||
    !payload.token ||
    !('user' in payload) ||
    typeof payload.user !== 'object' ||
    payload.user === null ||
    !('_id' in payload.user) ||
    typeof payload.user._id !== 'string' ||
    !('username' in payload.user) ||
    typeof payload.user.username !== 'string' ||
    !('email' in payload.user) ||
    typeof payload.user.email !== 'string' ||
    !('isAdmin' in payload.user) ||
    typeof payload.user.isAdmin !== 'boolean'
  ) {
    return null;
  }

  return {
    token: payload.token,
    user: {
      id: payload.user._id,
      username: payload.user.username,
      email: payload.user.email,
      isAdmin: payload.user.isAdmin,
      ...('createdAt' in payload.user && typeof payload.user.createdAt === 'string'
        ? { createdAt: payload.user.createdAt }
        : {}),
      ...('updatedAt' in payload.user && typeof payload.user.updatedAt === 'string'
        ? { updatedAt: payload.user.updatedAt }
        : {}),
    },
  };
}

function getErrorMessage(payload: unknown): string | null {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'message' in payload &&
    typeof payload.message === 'string'
  ) {
    return payload.message;
  }

  return null;
}

export default function Register() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post<unknown>('/auth/register', {
        username: username.trim(),
        email: email.trim(),
        password,
        isAdmin: false,
      });
      const result = getRegistrationResult(response.data);

      if (!result) {
        throw new Error(
          getErrorMessage(response.data) ??
            'The server returned an invalid registration response.',
        );
      }

      login(result.token, result.user);
      router.replace('/');
    } catch (submitError: unknown) {
      const responseMessage = axios.isAxiosError(submitError)
        ? getErrorMessage(submitError.response?.data)
        : null;

      setError(
        responseMessage ??
          (submitError instanceof Error
            ? submitError.message
            : 'Unable to create your account. Please try again.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12 sm:px-6">
      <main className="w-full max-w-md">
        <Card>
          <CardHeader className="space-y-3 text-center">
            <div
              aria-hidden="true"
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-800"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 7v14" />
                <path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 2 3 3 0 0 0-3-2H5a2 2 0 0 1-2-2Z" />
              </svg>
            </div>
            <div className="space-y-1">
              <CardTitle>Create your account</CardTitle>
              <CardDescription>Join BookStore and find your next read.</CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium text-slate-900">
                  Username
                </label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-slate-900">
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-slate-900">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  disabled={isSubmitting}
                  minLength={8}
                  pattern="(?=.*[A-Za-z])(?=.*\d).{8,}"
                  title="Use at least 8 characters, including a letter and a number."
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="confirm-password" className="text-sm font-medium text-slate-900">
                  Confirm password
                </label>
                <Input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center border-t border-slate-100 pt-5 text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              href="/login"
              className="ml-1 font-medium text-slate-900 underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
