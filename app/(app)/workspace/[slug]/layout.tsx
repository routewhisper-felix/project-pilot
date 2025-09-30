import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/server/auth/session';
import { getWorkspaceBySlug, getUserMembership } from '@/server/queries/workspace';

export default async function WorkspaceLayout({ params, children }: { params: { slug: string }, children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/handler/sign-in');

  const ws = await getWorkspaceBySlug(params.slug);
  if (!ws) redirect('/');

  const membership = await getUserMembership(ws.id, user.id);
  if (!membership) redirect('/');

  return <>{children}</>;
}


