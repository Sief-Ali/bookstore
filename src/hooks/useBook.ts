'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { fetchBookById, type Book } from '@/lib/books';

interface UseBookResult {
  book: Book | null;
  loading: boolean;
  error: string | null;
}

export function useBook(id: string): UseBookResult {
  const [state, setState] = useState<{
    id: string;
    book: Book | null;
    error: string | null;
  }>({ id: '', book: null, error: null });

  useEffect(() => {
    let active = true;

    fetchBookById(id)
      .then((book) => {
        if (active) setState({ id, book, error: null });
      })
      .catch((requestError: unknown) => {
        if (active) {
          if (axios.isAxiosError(requestError) && requestError.response?.status === 404) {
            setState({ id, book: null, error: null });
            return;
          }

          setState({
            id,
            book: null,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load this book.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isCurrent = state.id === id;
  return {
    book: isCurrent ? state.book : null,
    loading: !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
