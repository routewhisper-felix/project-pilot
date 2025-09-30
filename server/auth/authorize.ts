import { stackServerApp } from '@/stack';
import { db } from '@/lib/db';
import { artifacts, workspaceMembers, workspaces } from '@/drizzle/schema';
import { eq } from 'drizzle-orm';

export async function getUserOrNull() {
  return await stackServerApp.getUser({ tokenStore: 'nextjs-cookie' as any });
}

export async function getUserOrThrow() {
  const user = await getUserOrNull();
  if (!user) throw new Error('unauthorized');
  return user;
}

export async function getDefaultWorkspaceIdForUser(userId: string) {
  const ws = await db
    .select({ id: workspaces.id })
    .from(workspaceMembers)
    .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);
  return ws[0]?.id || null;
}

export async function getDefaultWorkspaceForUser(userId: string) {
  const ws = await db
    .select({ id: workspaces.id, slug: workspaces.slug })
    .from(workspaceMembers)
    .leftJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);
  return ws[0] || null;
}

export async function assertUserCanAccessArtifact(userId: string, artifactId: string) {
  const wsId = await getDefaultWorkspaceIdForUser(userId);
  if (!wsId) return false;
  const [row] = await db
    .select({ id: artifacts.id })
    .from(artifacts)
    .where(eq(artifacts.id, artifactId));
  if (!row) return false;
  const [owner] = await db
    .select({ id: artifacts.id })
    .from(artifacts)
    .where(eq(artifacts.id, artifactId))
    .where(eq(artifacts.workspaceId, wsId));
  return Boolean(owner);
}


