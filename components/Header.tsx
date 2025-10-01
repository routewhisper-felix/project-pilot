"use client";
import Link from 'next/link';
import { useUser, UserButton } from '@stackframe/stack';
import { useEffect, useState, Suspense } from 'react';

function HeaderContent() {
  const user = useUser({ or: 'return-null' });
  const [workspaceSlug, setWorkspaceSlug] = useState<string | null>(null);
  
  useEffect(() => {
    console.log('[header] user state:', { hasUser: !!user, userId: user?.id });
    // derive default workspace slug based on our ensureUserAndWorkspace scheme
    if (user?.id) setWorkspaceSlug(`ws-${user.id.slice(0, 8)}`);
  }, [user?.id]);

  return (
    <header className="w-full border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-semibold">ProjectPilot</Link>
        <nav className="flex items-center gap-3">
          {user && workspaceSlug && (
            <>
              <Link href={`/workspace/${workspaceSlug}`} className="text-sm text-gray-700 dark:text-gray-300">
                Workspace
              </Link>
              <Link href={`/workspace/${workspaceSlug}/personas`} className="text-sm text-gray-700 dark:text-gray-300">
                Personas
              </Link>
              <Link href={`/workspace/${workspaceSlug}/simulations`} className="text-sm text-gray-700 dark:text-gray-300">
                Simulations
              </Link>
              <Link href={`/artifacts`} className="text-sm text-gray-700 dark:text-gray-300">
                Artifacts
              </Link>
            </>
          )}
          {user ? (
            <UserButton />
          ) : (
            <Link href="/handler/sign-in" className="text-sm text-blue-600">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function Header() {
  return (
    <Suspense fallback={
      <header className="w-full border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="font-semibold">ProjectPilot</div>
          <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
        </div>
      </header>
    }>
      <HeaderContent />
    </Suspense>
  );
}
