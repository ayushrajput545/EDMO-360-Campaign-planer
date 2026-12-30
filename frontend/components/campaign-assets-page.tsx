"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RefreshCcw, CheckCircle2 } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ApiError } from "@/lib/api-client";
import {
  approveCampaignAsset,
  fetchCampaignAssets,
  generateCampaignAssets,
  regenerateCampaignAsset,
} from "@/services/campaign-service";
import type {
  AuthUser,
  GeneratedAsset,
  ValidationError,
} from "@/types/health";

export function CampaignAssetsPage({ user, campaignId }: { user: AuthUser; campaignId: string }) {
  const [assets, setAssets] = useState<GeneratedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [errors, setErrors] = useState<ValidationError[]>([]);

  useEffect(() => {
    let active = true;
    fetchCampaignAssets(campaignId)
      .then((data) => {
        if (active) setAssets(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignId]);

  async function generate() {
    setWorking("generate");
    setErrors([]);
    try {
      setAssets(await generateCampaignAssets(campaignId));
    } finally {
      setWorking("");
    }
  }

  async function regenerate(assetId: string) {
    setWorking(assetId);
    setErrors([]);
    try {
      const asset = await regenerateCampaignAsset(campaignId, assetId);
      setAssets((current) => current.map((item) => item._id === assetId ? asset : item));
    } finally {
      setWorking("");
    }
  }

  async function approve(assetId: string) {
    setWorking(assetId);
    setErrors([]);
    try {
      const asset = await approveCampaignAsset(campaignId, assetId);
      setAssets((current) => current.map((item) => item._id === assetId ? asset : item));
    } catch (reason) {
      if (reason instanceof ApiError) {
        const details = reason.details;
        setErrors(Array.isArray(details) ? details : []);
      }
    } finally {
      setWorking("");
    }
  }

  function fieldErrors(assetId: string, fieldName: string) {
    return errors.filter((error) => error.assetId === assetId && error.fieldName === fieldName);
  }

  return (
    <DashboardShell user={user} title="Campaign Assets" description="Review, regenerate, and approve generated content.">
      {assets.length === 0 && !loading && (
        <button onClick={generate} disabled={working === "generate"} className="rounded-lg bg-slate-950 px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
          {working === "generate" ? "Generating..." : "Generate campaign assets"}
        </button>
      )}
      {loading ? (
        <div className="flex h-40 items-center justify-center"><LoaderCircle className="size-5 animate-spin" /></div>
      ) : (
        <div className="mt-6 grid gap-5">
          {assets.map((asset) => (
            <article key={asset._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">{asset.channelName}</p>
                  <h2 className="mt-1 font-semibold">{asset.assetType.replaceAll("_", " ")}</h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">{asset.status}</span>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {Object.entries(asset.content).map(([fieldName, value]) => (
                  <div key={fieldName}>
                    <div className="flex justify-between gap-3">
                      <p className="text-xs font-medium capitalize text-slate-600">{fieldName.replaceAll(/([A-Z])/g, " $1")}</p>
                      {typeof value === "string" && asset.channelName === "Google Search Ads" && ["headline", "description"].includes(fieldName) && (
                        <p className="text-xs text-slate-500">{value.length}/{fieldName === "headline" ? 30 : 90}</p>
                      )}
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                      {typeof value === "object" ? JSON.stringify(value, null, 2) : String(value)}
                    </pre>
                    {fieldErrors(asset._id, fieldName).map((error) => (
                      <p key={error.errorType} className="mt-2 text-xs text-red-600">{error.errorMessage}</p>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4">
                <button onClick={() => regenerate(asset._id)} disabled={working === asset._id} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm">
                  <RefreshCcw className="size-4" />
                  Regenerate
                </button>
                <button onClick={() => approve(asset._id)} disabled={working === asset._id || asset.status === "APPROVED"} className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-950 px-3 text-sm text-white disabled:opacity-60">
                  <CheckCircle2 className="size-4" />
                  {asset.status === "APPROVED" ? "Approved" : "Approve"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
