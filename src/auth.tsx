import React, { createContext, useCallback, useContext, useState } from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

export const clerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
const RetryContext = createContext<() => void>(() => {});
export function useRetryAuth() { return useContext(RetryContext); }
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return <RetryContext.Provider value={retry}>
    {clerkKey
      ? <ClerkProvider key={attempt} publishableKey={clerkKey} tokenCache={tokenCache}>{children}</ClerkProvider>
      : <>{children}</>}
  </RetryContext.Provider>;
}
export function useDriverToken() { return useAuth().getToken; }
