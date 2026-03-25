'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, useUser } from '@clerk/clerk-react';
import { ToastProvider } from '@/lib/toast-context';
import { StyleProvider } from '@/lib/StyleSystem';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { queryClient } from '@/lib/queryClient';

/* ── App-level user context ────────────────────────────────────────────────
   Abstracts Clerk so the rest of the app never imports @clerk/* directly.
   When Clerk is absent (no key), user is null — no crash, no throw.
   ──────────────────────────────────────────────────────────────────────── */
interface AppUser {
  user: any | null;
  isLoaded: boolean;
  isSignedIn: boolean;
}
const AppUserContext = createContext<AppUser>({ user: null, isLoaded: true, isSignedIn: false });
export const useAppUser = () => useContext(AppUserContext);
/** Backward-compat alias — so existing `import { useUser } from '@/app/providers'` just works */
export { useAppUser as useUser };

/** Bridge: lives INSIDE ClerkProvider, reads useUser, feeds AppUserContext */
function ClerkUserBridge({ children }: { children: React.ReactNode }) {
  const { user, isLoaded, isSignedIn } = useUser();
  return (
    <AppUserContext.Provider value={{ user: user ?? null, isLoaded, isSignedIn: !!isSignedIn }}>
      {children}
    </AppUserContext.Provider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [clerkKey, setClerkKey] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const key = (window as any).__ENV?.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    setClerkKey(key || null);
    setMounted(true);
  }, []);

  const content = (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <StyleProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </StyleProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );

  if (!mounted) {
    return <div />;
  }

  // No Clerk key → bypass auth, user stays null via default context
  if (!clerkKey) {
    return content;
  }

  // Clerk key present → wrap with provider + bridge that feeds useAppUser
  return (
    <ClerkProvider publishableKey={clerkKey}>
      <ClerkUserBridge>
        {content}
      </ClerkUserBridge>
    </ClerkProvider>
  );
}
