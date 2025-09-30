import { db } from '@/lib/db';
import { workspaces, workspaceMembers, users } from '@/drizzle/schema';
import { and, eq } from 'drizzle-orm';

export async function getWorkspaceBySlug(slug: string) {
  const [ws] = await db.select().from(workspaces).where(eq(workspaces.slug, slug));
  return ws || null;
}

export async function getUserMembership(workspaceId: string, userId: string) {
  const [member] = await db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)));
  return member || null;
}

export async function listWorkspaceMembers(workspaceId: string) {
  const rows = await db
    .select({ id: users.id, email: users.email, name: users.name, role: workspaceMembers.role })
    .from(workspaceMembers)
    .leftJoin(users, eq(users.id, workspaceMembers.userId))
    .where(eq(workspaceMembers.workspaceId, workspaceId));
  return rows;
}


