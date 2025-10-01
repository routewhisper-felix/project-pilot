import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { getCurrentUser } from '@/server/auth/session';
import { ensureUserAndWorkspace } from '@/server/actions/workspace';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  try {
    const reqCookies = await cookies();
    const cookieNames = reqCookies.getAll().map((c) => c.name);
    const reqHeaders = await headers();
    const hasXStackAuthHeader = !!reqHeaders.get('x-stack-auth');
    console.log('[layout:(app)] AppLayout: request diagnostics', { cookieNames, hasXStackAuthHeader });

    const user = await getCurrentUser();
    if (!user) {
      console.warn('[layout:(app)] AppLayout: no user, redirecting to sign-in', {
        after: '/chat',
      });
      redirect('/handler/sign-in?after_auth_return_to=%2Fchat');
    }

    console.log('[layout:(app)] AppLayout: user resolved', {
      userId: user.id,
      primaryEmail: user.primaryEmail,
      displayName: user.displayName,
    });

    await ensureUserAndWorkspace({ id: user.id, primaryEmail: user.primaryEmail, displayName: user.displayName });
    console.log('[layout:(app)] AppLayout: ensureUserAndWorkspace completed');
    return <>{children}</>;
  } catch (error) {
    console.error('[layout:(app)] AppLayout: error', error);
    throw error;
  }
}


