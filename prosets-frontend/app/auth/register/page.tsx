import { redirect } from 'next/navigation';
import { auth0 } from '@/lib/auth0';

export default async function RegisterPage() {
  const session = await auth0.getSession();
  if (session) {
    redirect('/assets');
  }
  // Delegate to the /auth/login route with signup screen hint
  redirect('/auth/login?screen_hint=signup&returnTo=/assets');
}
