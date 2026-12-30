"use client";

import type { ReactNode } from "react";
import {
  Activity,
  LayoutDashboard,
  Megaphone,
  PlusCircle,
  LogOut,
  Menu,
  Bot,
} from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthUser } from "@/types/health";
import { logout } from "@/services/auth-service";
import { CampaignChatPanel } from "@/components/campaign-chat-panel";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Campaigns", href: "/campaigns", icon: Megaphone },
  { label: "Create Campaign", href: "/campaigns/new", icon: PlusCircle },
  { label: "Campaign Drafts", href: "/campaign-drafts", icon: Megaphone },
  { label: "Activity Logs", href: "/activity", icon: Activity },
];

export function DashboardShell({
  user,
  title,
  description,
  children,
}: {
  user: AuthUser;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-200 px-6">
          <div className="grid size-10 place-items-center rounded-xl bg-slate-950 text-sm font-bold text-white">
            E360
          </div>
          <div>
            <p className="font-semibold">EDMO 360</p>
            <p className="text-xs text-slate-500">Campaign Planner</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-4 py-6">
          {navigation.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            >
              <Icon className="size-4" />
              {label}
            </a>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </aside>
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="grid size-9 place-items-center rounded-lg border border-slate-200 lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div>
              <h1 className="text-lg font-semibold">{title}</h1>
              <p className="hidden text-sm text-slate-500 sm:block">{description}</p>
            </div>
          </div>
          <button
            aria-label="Open campaign assistant"
            onClick={() => setChatOpen(true)}
            className="grid size-9 place-items-center rounded-lg border border-slate-200 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Bot className="size-4" />
          </button>
        </header>
        <main className="p-4 sm:p-8">{children}</main>
      </div>
      {chatOpen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4">
          <section className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-semibold">Campaign AI Assistant</h2>
                <p className="text-sm text-slate-500">Choose a prompt or enter your own campaign instruction.</p>
              </div>
              <button
                type="button"
                aria-label="Close campaign assistant"
                onClick={() => setChatOpen(false)}
                className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto">
              <CampaignChatPanel />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
