'use client';

import { useEffect, type ReactNode } from 'react';

interface AdminModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

export function AdminModal({ title, description, onClose, children }: AdminModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        aria-describedby={description ? 'admin-modal-description' : undefined}
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-xl sm:rounded-2xl sm:p-6"
      >
        <header className="mb-5">
          <h2 id="admin-modal-title" className="text-xl font-semibold text-slate-900">
            {title}
          </h2>
          {description && (
            <p id="admin-modal-description" className="mt-1 text-sm text-slate-600">
              {description}
            </p>
          )}
        </header>
        {children}
      </section>
    </div>
  );
}
