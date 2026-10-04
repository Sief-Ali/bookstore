'use client';

import { useEffect, useState } from 'react';
import {
  clearAuthorsCache,
  fetchAuthors,
  type AuthorsQuery,
  type AuthorsPage,
} from '@/lib/authors';

interface UseAuthorsResult extends AuthorsPage {
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAuthors(options: AuthorsQuery = {}): UseAuthorsResult {
  const page = options.page ?? 1;
  const limit = options.limit ?? 7;
  const search = options.search?.trim() ?? '';
  const [reload, setReload] = useState(0);
  const requestKey = JSON.stringify({ page, limit, search, reload });
  const [state, setState] = useState<{
    requestKey: string;
    result: AuthorsPage;
    error: string | null;
  }>({
    requestKey: '',
    result: { authors: [], page, limit },
    error: null,
  });

  useEffect(() => {
    let active = true;

    fetchAuthors({ page, limit, search })
      .then((result) => {
        if (active) setState({ requestKey, result, error: null });
      })
      .catch((requestError: unknown) => {
        if (active) {
          setState({
            requestKey,
            result: { authors: [], page, limit },
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load authors. Please try again.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [page, limit, search, reload, requestKey]);

  const isCurrentRequest = state.requestKey === requestKey;

  return {
    ...(isCurrentRequest ? state.result : { authors: [], page, limit }),
    loading: !isCurrentRequest,
    error: isCurrentRequest ? state.error : null,
    refetch: () => {
      clearAuthorsCache();
      setReload((value) => value + 1);
    },
  };
}
