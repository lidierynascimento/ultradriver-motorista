import React from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

export const clerkKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return clerkKey
    ? <ClerkProvider publishableKey={clerkKey} tokenCache={tokenCache}>{children}</ClerkProvider>
    : <>{children}</>;
}
export function useDriverToken() {
  return useAuth().getToken;
}
