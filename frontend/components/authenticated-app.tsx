"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { LoginPanel } from "@/components/login-panel";
import { ApiError } from "@/lib/api-client";
import { fetchCurrentUser } from "@/services/auth-service";
import type { AuthUser } from "@/types/health";

export function AuthenticatedApp({ children }: { children: (user: AuthUser) => React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadUser() {
    try {
      setUser(await fetchCurrentUser());
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) setUser(null);
      else setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50">
        <LoaderCircle className="size-6 animate-spin text-slate-500" />
      </main>
    );
  }
  if (!user) return <LoginPanel onAuthenticated={() => void loadUser()} />;
  if (user.role !== "MARKETING") {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Campaign planner access denied</h1>
          <p className="mt-3 text-sm text-slate-500">This workspace is available only to MARKETING users.</p>
        </section>
      </main>
    );
  }
  return children(user);
}
