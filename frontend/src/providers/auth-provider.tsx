"use client";

import { startTransition, useEffect, useState } from "react";

import { fetchCurrentUser } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

const STORAGE_KEY = "ww_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const token = useAuthStore((state) => state.token);
  const setToken = useAuthStore((state) => state.setToken);
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      const savedToken = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (savedToken && !token) {
        setToken(savedToken);
        try {
          const user = await fetchCurrentUser(savedToken);
          if (!cancelled) {
            setUser(user);
          }
        } catch {
          if (!cancelled) {
            setToken(null);
          }
        }
      }
      if (!cancelled) {
        startTransition(() => setHydrated(true));
      }
    };
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [setToken, setUser, token]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-muted-foreground">
        Loading your personalized workspace...
      </div>
    );
  }

  return <>{children}</>;
}
