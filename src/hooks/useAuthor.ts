'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { fetchAuthorById, type Author } from '@/lib/authors';

interface UseAuthorResult {
  author: Author | null;
  loading: boolean;
  error: string | null;
}

export function useAuthor(id: string): UseAuthorResult {
  const [state, setState] = useState<{
    id: string;
    author: Author | null;
    error: string | null;
  }>({ id: '', author: null, error: null });

  useEffect(() => {
    let active = true;

    fetchAuthorById(id)
      .then((author) => {
        if (active) setState({ id, author, error: null });
      })
      .catch((requestError: unknown) => {
        if (active) {
          if (axios.isAxiosError(requestError) && requestError.response?.status === 404) {
            setState({ id, author: null, error: null });
            return;
          }

          setState({
            id,
            author: null,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load this author.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isCurrent = state.id === id;
  return {
    author: isCurrent ? state.author : null,
    loading: !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
