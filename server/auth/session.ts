import { stackServerApp } from '@/stack';

export async function getCurrentUser() {
  const user = await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
  return user;
}


