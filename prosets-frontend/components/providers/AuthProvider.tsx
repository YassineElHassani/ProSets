'use client';

import { Auth0Provider } from '@auth0/nextjs-auth0/client';
import { ReactNode } from 'react';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Auth0Provider feeds the useUser() hook. It fetches the session from
  // /auth/profile which is served automatically by proxy.ts.
  return <Auth0Provider>{children}</Auth0Provider>;
}
