'use client';

import { useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { fetchUserById, updateUserProfile } from '@/lib/users';
import { useAuthStore, type User } from '@/stores/useAuthStore';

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

  return error instanceof Error ? error.message : 'Unable to load your profile.';
}

export default function ProfilePage() {
  const router = useRouter();
  const { user: sessionUser, isAuthenticated, loading: authLoading, updateUser } = useAuthStore();
  const userId = sessionUser?.id ?? '';
  const [profileState, setProfileState] = useState<{
    userId: string;
    profile: User | null;
    error: string | null;
  }>({ userId: '', profile: null, error: null });
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const profile = profileState.userId === userId ? profileState.profile : null;
  const error = profileState.userId === userId ? profileState.error : null;
  const loadingProfile = Boolean(userId) && profileState.userId !== userId;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !userId) return;

    let active = true;

    fetchUserById(userId)
      .then((loadedProfile) => {
        if (!active) return;
        setProfileState({ userId, profile: loadedProfile, error: null });
        setUsername(loadedProfile.username);
        setEmail(loadedProfile.email);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setProfileState({ userId, profile: null, error: getErrorMessage(requestError) });
        }
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, userId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !profile) {
      setFormError('Your profile is not available to update.');
      return;
    }

    setSaving(true);
    setFormError(null);
    setSuccess(null);

    try {
      const updatedProfile = await updateUserProfile(userId, {
        username: username.trim(),
        email: email.trim(),
      });
      updateUser(updatedProfile);
      setProfileState({ userId, profile: updatedProfile, error: null });
      setUsername(updatedProfile.username);
      setEmail(updatedProfile.email);
      setSuccess('Your profile has been updated.');
    } catch (requestError: unknown) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || !isAuthenticated || loadingProfile) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <p role="status" className="text-sm text-slate-600">Loading your profile…</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 justify-center bg-slate-50 px-4 py-12 sm:px-6">
      <div className="w-full max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Your profile</CardTitle>
            <CardDescription>Update the name and email on your account.</CardDescription>
          </CardHeader>
          <CardContent>
            {profile ? (
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <label htmlFor="profile-username" className="text-sm font-medium text-slate-900">
                    Username
                  </label>
                  <Input
                    id="profile-username"
                    name="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    required
                    minLength={3}
                    maxLength={30}
                    pattern="[A-Za-z0-9_-]+"
                    title="Use 3–30 letters, numbers, underscores, or hyphens."
                    autoComplete="username"
                    disabled={saving}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="profile-email" className="text-sm font-medium text-slate-900">
                    Email
                  </label>
                  <Input
                    id="profile-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    autoComplete="email"
                    disabled={saving}
                  />
                </div>
                <p className="text-sm text-slate-600">
                  Account type: {profile.isAdmin ? 'Administrator' : 'Member'}
                </p>

                {(formError || error) && (
                  <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {formError ?? error}
                  </p>
                )}
                {success && (
                  <p role="status" className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                    {success}
                  </p>
                )}

                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save changes'}
                </Button>
              </form>
            ) : (
              <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error ?? 'Unable to load your profile.'}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
