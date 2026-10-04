'use client';

import { useEffect, useState } from 'react';
import {
  clearBooksCache,
  fetchBooks,
  type BookQuery,
  type BooksPage,
} from '@/lib/books';

interface UseBooksResult extends BooksPage {
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useBooks(options: BookQuery = {}): UseBooksResult {
  const page = options.page ?? 1;
  const limit = options.limit ?? 7;
  const search = options.search?.trim() ?? '';
  const authorId = options.authorId ?? '';
  const [reload, setReload] = useState(0);
  const requestKey = JSON.stringify({ page, limit, search, authorId, reload });
  const [state, setState] = useState<{
    requestKey: string;
    result: BooksPage;
    error: string | null;
  }>({
    requestKey: '',
    result: { books: [], page, limit },
    error: null,
  });

  useEffect(() => {
    let active = true;

    fetchBooks({
      page,
      limit,
      ...(search ? { search } : {}),
      ...(authorId ? { authorId } : {}),
    })
      .then((data) => {
        if (active) setState({ requestKey, result: data, error: null });
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setState({
          requestKey,
          result: { books: [], page, limit },
          error:
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load books. Please try again.',
        });
      });

    return () => {
      active = false;
    };
  }, [page, limit, search, authorId, reload, requestKey]);

  const isCurrentRequest = state.requestKey === requestKey;

  return {
    ...(isCurrentRequest ? state.result : { books: [], page, limit }),
    loading: !isCurrentRequest,
    error: isCurrentRequest ? state.error : null,
    refetch: () => {
      clearBooksCache();
      setReload((value) => value + 1);
    },
  };
}
