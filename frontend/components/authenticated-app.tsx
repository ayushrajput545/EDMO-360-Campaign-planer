"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { LoginPanel } from "@/components/login-panel";
import { ApiError } from "@/lib/api-client";
import { fetchCurrentUser, logout } from "@/services/auth-service";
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
          <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            Use the development marketing account:
            <span className="mt-1 block font-medium">marketing@connected.example.edu</span>
            <span className="block font-medium">MarketingDemo!2026</span>
          </p>
          <button
            type="button"
            onClick={async () => {
              await logout();
              setUser(null);
              setLoading(false);
            }}
            className="mt-5 h-11 w-full rounded-lg bg-slate-950 px-4 text-sm font-medium text-white"
          >
            Back to login
          </button>
        </section>
      </main>
    );
  }
  return children(user);
}
