"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchCampaigns } from "@/services/campaign-service";
import type { AuthUser, Campaign } from "@/types/health";

export function CampaignDraftsPage({ user }: { user: AuthUser }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCampaigns()
      .then((data) => {
        if (active) setCampaigns(data.filter((campaign) => campaign.status === "APPROVED"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardShell user={user} title="Campaign Drafts" description="Approved campaigns ready for the next workflow stage.">
      {loading ? (
        <div className="flex h-40 items-center justify-center"><LoaderCircle className="size-5 animate-spin" /></div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No approved campaigns yet.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {campaigns.map((campaign) => (
            <article key={campaign._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">{campaign.status}</span>
              <h2 className="mt-4 font-semibold">{campaign.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{campaign.program} · {campaign.eventType}</p>
              <p className="mt-4 text-sm text-slate-600">{campaign.recommendations?.filter((item) => item.selected).length || 0} selected channels</p>
              <Link href={`/campaigns/${campaign._id}/assets`} className="mt-5 inline-block text-sm font-semibold text-indigo-600">
                Review and approve assets
              </Link>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
