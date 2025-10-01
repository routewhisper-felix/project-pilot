import { stackServerApp } from '@/stack';
import { cookies, headers } from 'next/headers';

export async function getCurrentUser() {
  try {
    const reqCookies = await cookies();
    const allCookies = reqCookies.getAll();
    const cookieNames = allCookies.map((c) => c.name);
    const stackRelatedCookies = allCookies
      .filter((c) => c.name.toLowerCase().includes('stack'))
      .map((c) => ({ name: c.name, present: typeof c.value === 'string' && c.value.length > 0 }));

    const reqHeaders = await headers();
    const hasXStackAuthHeader = !!reqHeaders.get('x-stack-auth');

    // High-signal auth diagnostics; avoids logging secrets
    console.log('[auth] getCurrentUser: incoming request context', {
      cookieNames,
      stackRelatedCookies,
      hasXStackAuthHeader,
    });

    const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
    console.log('[auth] getCurrentUser: result', {
      hasUser: !!user,
      userId: user?.id,
      isAnonymous: user?.isAnonymous,
      primaryEmailVerified: user?.primaryEmailVerified,
    });
    return user;
  } catch (error) {
    console.error('[auth] getCurrentUser: error', error);
    throw error;
  }
}


