import { redirect } from 'next/navigation';
import { auth0 } from '@/lib/auth0';

export default async function LoginPage() {
  const session = await auth0.getSession();
  if (session) {
    redirect('/assets');
  }
  // Delegate to the /auth/login route mounted by proxy.ts
  redirect('/auth/login?returnTo=/assets');
}
