"use server";
import { db } from '@/lib/db';
import { users, workspaces, workspaceMembers } from '@/drizzle/schema';
import { eq, and } from 'drizzle-orm';

export async function ensureUserAndWorkspace(user: { id: string; primaryEmail?: string | null; displayName?: string | null }) {
  // Upsert user
  const email = user.primaryEmail ?? undefined;
  const name = user.displayName ?? undefined;

  const [existing] = await db.select().from(users).where(eq(users.id, user.id));
  if (!existing) {
    await db.insert(users).values({ id: user.id, email: email || `${user.id}@users.stack-auth`, name }).onConflictDoNothing();
  }

  // Ensure default workspace
  const slug = `ws-${user.id.slice(0, 8)}`;
  const [ws] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.slug, slug));
  let workspaceId = ws?.id;
  if (!workspaceId) {
    const inserted = await db
      .insert(workspaces)
      .values({ name: user.displayName || 'My Workspace', slug, createdByUserId: user.id })
      .returning({ id: workspaces.id });
    workspaceId = inserted[0].id;
  }

  // Ensure membership
  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, user.id)));
  if (!member) {
    await db.insert(workspaceMembers).values({ workspaceId, userId: user.id, role: 'owner' });
  }

  return { workspaceId };
}


