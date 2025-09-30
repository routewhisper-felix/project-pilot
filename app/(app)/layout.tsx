import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { ensureUserAndWorkspace } from '@/server/actions/workspace';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/handler/sign-in');
  }

  await ensureUserAndWorkspace({ id: user.id, primaryEmail: user.primaryEmail, displayName: user.displayName });
  return <>{children}</>;
}


