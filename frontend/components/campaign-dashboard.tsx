"use client";

import { useEffect, useState } from "react";
import { ArrowRight, FileEdit, Megaphone, Rocket, CheckCircle2, LoaderCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchCampaigns } from "@/services/campaign-service";
import type { AuthUser, Campaign } from "@/types/health";

export function CampaignDashboard({ user }: { user: AuthUser }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCampaigns()
      .then((data) => {
        if (active) setCampaigns(data);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load campaigns");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const draft = campaigns.filter((campaign) => campaign.status === "DRAFT").length;
  const approved = campaigns.filter((campaign) => campaign.status === "APPROVED").length;
  const launched = campaigns.filter((campaign) => ["LAUNCHING", "LAUNCHED", "LIVE"].includes(campaign.status)).length;
  const stats = [
    { label: "Total campaigns", value: campaigns.length, icon: Megaphone, tone: "bg-indigo-50 text-indigo-600" },
    { label: "Draft campaigns", value: draft, icon: FileEdit, tone: "bg-amber-50 text-amber-600" },
    { label: "Approved", value: approved, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Launched", value: launched, icon: Rocket, tone: "bg-sky-50 text-sky-600" },
  ];

  return (
    <DashboardShell
      user={user}
      title="Overview"
      description="Monitor campaign performance and plan your next launch."
    >
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-600">Campaign workspace</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">Welcome back, {user.name}</h2>
          <p className="mt-2 text-sm text-slate-500">Create a campaign brief and move from strategy to execution.</p>
        </div>
        <a href="/campaigns/new" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 text-sm font-medium text-white">
          Create new campaign
          <ArrowRight className="size-4" />
        </a>
      </section>

      {error && <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading ? (
        <div className="mt-6 flex h-40 items-center justify-center text-slate-500">
          <LoaderCircle className="mr-2 size-5 animate-spin" />
          Loading campaign data...
        </div>
      ) : (
        <>
          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, icon: Icon, tone }) => (
              <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className={`grid size-10 place-items-center rounded-lg ${tone}`}>
                  <Icon className="size-5" />
                </div>
                <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
              </article>
            ))}
          </section>
          <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="font-semibold">Recent campaign activity</h2>
                <p className="mt-1 text-sm text-slate-500">Latest campaign briefs created in your workspace.</p>
              </div>
            </div>
            {campaigns.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">No campaigns yet. Create your first campaign brief.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {campaigns.slice(0, 6).map((campaign) => (
                  <div key={campaign._id} className="flex items-center justify-between gap-4 p-5">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{campaign.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{campaign.program} · {campaign.eventType}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{campaign.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </DashboardShell>
  );
}
