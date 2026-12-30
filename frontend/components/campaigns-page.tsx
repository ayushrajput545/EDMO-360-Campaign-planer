"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchCampaigns } from "@/services/campaign-service";
import type { AuthUser, Campaign } from "@/types/health";

export function CampaignsPage({ user }: { user: AuthUser }) {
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

  return (
    <DashboardShell user={user} title="Campaigns" description="View and manage campaign briefs.">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">All campaigns</h2>
          <p className="mt-2 text-sm text-slate-500">Campaign briefs persisted in MongoDB.</p>
        </div>
        <a href="/campaigns/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 px-4 text-sm font-medium text-white">
          <Plus className="size-4" />
          New campaign
        </a>
      </div>
      {error && <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading ? (
        <div className="flex h-40 items-center justify-center"><LoaderCircle className="size-5 animate-spin" /></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {campaigns.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">No campaigns created yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {campaigns.map((campaign) => (
                <div key={campaign._id} className="grid gap-3 p-5 sm:grid-cols-[1fr_180px_140px] sm:items-center">
                  <div>
                    <p className="font-medium">{campaign.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{campaign.program} · {campaign.audience}</p>
                  </div>
                  <p className="text-sm text-slate-500">{new Date(campaign.eventDate).toLocaleDateString()}</p>
                  <span className="justify-self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{campaign.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
