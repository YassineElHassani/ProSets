'use client';

import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      toastOptions={{
        style: {
          background: 'hsl(var(--background))',
          color: 'hsl(var(--foreground))',
          border: '1px solid hsl(var(--border))',
        },
        classNames: {
          error: 'text-destructive',
          success: 'text-green-600',
          warning: 'text-yellow-600',
          info: 'text-blue-600',
        },
      }}
    />
  );
}
