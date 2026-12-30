"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchActivityLogs } from "@/services/campaign-service";
import type { AuthUser, AuditLog } from "@/types/health";

export function ActivityLogsPage({ user }: { user: AuthUser }) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [campaignFilter, setCampaignFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    fetchActivityLogs()
      .then((data) => {
        if (active) setLogs(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const campaigns = useMemo(
    () => Array.from(new Set(logs.map((log) => typeof log.campaignId === "object" ? log.campaignId.title : String(log.campaignId)))),
    [logs],
  );
  const filteredLogs = logs.filter((log) => {
    const campaignName = typeof log.campaignId === "object" ? log.campaignId.title : String(log.campaignId);
    return (actionFilter === "ALL" || log.action === actionFilter) &&
      (campaignFilter === "ALL" || campaignName === campaignFilter);
  });

  return (
    <DashboardShell user={user} title="Activity Logs" description="Review important campaign and asset changes.">
      <section className="mb-6 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Action
          <select value={actionFilter} onChange={(event) => setActionFilter(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
            <option value="ALL">All actions</option>
            {["CAMPAIGN_PLAN_APPROVED", "ASSET_APPROVED", "ASSET_EDITED", "ASSET_REGENERATED", "CAMPAIGN_LAUNCHED"].map((action) => (
              <option key={action} value={action}>{action.replaceAll("_", " ")}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Campaign
          <select value={campaignFilter} onChange={(event) => setCampaignFilter(event.target.value)} className="mt-2 h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
            <option value="ALL">All campaigns</option>
            {campaigns.map((campaign) => <option key={campaign} value={campaign}>{campaign}</option>)}
          </select>
        </label>
      </section>
      {loading ? (
        <div className="flex h-40 items-center justify-center"><LoaderCircle className="size-5 animate-spin" /></div>
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No activity logs match this filter.</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {filteredLogs.map((log) => {
            const campaignName = typeof log.campaignId === "object" ? log.campaignId.title : log.campaignId;
            return (
              <article key={log._id} className="grid gap-3 border-b border-slate-100 p-5 last:border-0 md:grid-cols-[180px_1fr_1fr_180px] md:items-center">
                <p className="text-sm font-medium">{log.userEmail}</p>
                <p className="text-sm font-semibold">{log.action.replaceAll("_", " ")}</p>
                <div>
                  <p className="text-sm">{campaignName}</p>
                  {log.assetId && <p className="mt-1 text-xs text-slate-500">Asset: {log.assetId}</p>}
                  {Object.keys(log.metadata).length > 0 && (
                    <p className="mt-1 text-xs text-slate-500">{JSON.stringify(log.metadata)}</p>
                  )}
                </div>
                <time className="text-sm text-slate-500">{new Date(log.timestamp).toLocaleString()}</time>
              </article>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
