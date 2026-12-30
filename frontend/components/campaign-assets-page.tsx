"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RefreshCcw, CheckCircle2, Save } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ApiError } from "@/lib/api-client";
import { getCharacterLimit, validateAssetContent } from "@/lib/content-validation";
import {
  approveCampaignAsset,
  fetchCampaignAssets,
  fetchCampaigns,
  generateCampaignAssets,
  regenerateCampaignAsset,
  updateCampaignAsset,
  rejectCampaignAsset,
  launchCampaign,
} from "@/services/campaign-service";
import type {
  AuthUser,
  GeneratedAsset,
  ValidationError,
  Campaign,
  LaunchSummary,
} from "@/types/health";

export function CampaignAssetsPage({ user, campaignId }: { user: AuthUser; campaignId: string }) {
  const [assets, setAssets] = useState<GeneratedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [draftContent, setDraftContent] = useState<Record<string, Record<string, unknown>>>({});
  const [notice, setNotice] = useState("");
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [confirmLaunch, setConfirmLaunch] = useState(false);
  const [launchSummary, setLaunchSummary] = useState<LaunchSummary | null>(null);

  useEffect(() => {
    let active = true;
    fetchCampaignAssets(campaignId)
      .then((data) => {
        if (active) {
          const safeAssets = Array.isArray(data) ? data : [];
          setAssets(safeAssets);
          setDraftContent(Object.fromEntries(
            safeAssets.map((asset) => [
              asset._id,
              asset.content && typeof asset.content === "object" && !Array.isArray(asset.content)
                ? asset.content
                : {},
            ]),
          ));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    fetchCampaigns()
      .then((campaigns) => {
        if (active) setCampaign(campaigns.find((item) => item._id === campaignId) || null);
      });
    return () => {
      active = false;
    };
  }, [campaignId]);

  async function generate() {
    setWorking("generate");
    setErrors([]);
    try {
      const generated = await generateCampaignAssets(campaignId);
      setAssets(generated);
      setDraftContent(Object.fromEntries(
        generated.map((asset) => [
          asset._id,
          asset.content && typeof asset.content === "object" && !Array.isArray(asset.content)
            ? asset.content
            : {},
        ]),
      ));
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
      setDraftContent((current) => ({
        ...current,
        [assetId]: asset.content && typeof asset.content === "object" && !Array.isArray(asset.content)
          ? asset.content
          : {},
      }));
    } finally {
      setWorking("");
    }
  }

  async function approve(assetId: string) {
    const asset = assets.find((item) => item._id === assetId);
    if (!asset || !window.confirm(`Approve ${asset.channelName} ${asset.assetType.replaceAll("_", " ").toLowerCase()}?`)) {
      return;
    }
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

  async function save(assetId: string) {
    setWorking(assetId);
    setErrors([]);
    try {
      const asset = await updateCampaignAsset(campaignId, assetId, draftContent[assetId] || {});
      setAssets((current) => current.map((item) => item._id === assetId ? asset : item));
      setNotice("Changes saved. Approval was reset.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save changes");
    } finally {
      setWorking("");
    }
  }

  async function reject(assetId: string) {
    if (!window.confirm("Reject this asset? It will require regeneration or editing before approval.")) return;
    setWorking(assetId);
    try {
      const asset = await rejectCampaignAsset(campaignId, assetId);
      setAssets((current) => current.map((item) => item._id === assetId ? asset : item));
    } finally {
      setWorking("");
    }
  }

  async function launch() {
    if (!window.confirm("Confirm launch for this campaign?")) return;
    setWorking("launch");
    setNotice("");
    try {
      const result = await launchCampaign(campaignId);
      setLaunchSummary(result.launchSummary);
      setConfirmLaunch(false);
      setNotice("Campaign moved to launch stage.");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Campaign cannot launch yet");
    } finally {
      setWorking("");
    }
  }

  function fieldErrors(assetId: string, fieldName: string) {
    const asset = assets.find((item) => item._id === assetId);
    const frontendErrors = asset
      ? validateAssetContent(
          asset.channelName,
          asset.assetType,
          draftContent[assetId] ?? asset.content ?? {},
        )
          .filter((error) => error.fieldName === fieldName)
          .map((error) => ({
            assetId,
            fieldName,
            errorType: "REQUIRED_FIELD" as const,
            errorMessage: error.message,
            currentLength: error.currentLength,
            maximumLength: error.maximumLength,
          }))
      : [];
    return [
      ...frontendErrors,
      ...errors.filter((error) => error.assetId === assetId && error.fieldName === fieldName),
    ].filter(
      (error, index, allErrors) =>
        allErrors.findIndex(
          (candidate) =>
            candidate.fieldName === error.fieldName &&
            candidate.errorType === error.errorType,
        ) === index,
    );
  }

  function clearFieldErrors(assetId: string, fieldName: string) {
    setErrors((current) =>
      current.filter(
        (error) => !(error.assetId === assetId && error.fieldName === fieldName),
      ),
    );
  }

  function assetHasValidationErrors(asset: GeneratedAsset): boolean {
    return validateAssetContent(
      asset.channelName,
      asset.assetType,
      draftContent[asset._id] ?? asset.content ?? {},
    ).length > 0;
  }

  const approvedCount = assets.filter((asset) => asset.status === "APPROVED").length;
  const adCount = assets.filter((asset) => asset.assetType === "ADVERTISEMENT_COPY").length;
  const adApproved = assets.filter((asset) => asset.assetType === "ADVERTISEMENT_COPY" && asset.status === "APPROVED").length;
  const landingApproved = assets.some((asset) => asset.assetType === "LANDING_PAGE" && asset.status === "APPROVED");
  const formApproved = assets.some((asset) => asset.assetType === "REGISTRATION_FORM" && asset.status === "APPROVED");
  const allRequiredApproved = assets.length > 0 && adCount > 0 && adApproved === adCount && landingApproved && formApproved;
  const selectedChannels = campaign?.recommendations?.filter((recommendation) => recommendation.selected) || [];
  const selectedBudget = selectedChannels.reduce((total, recommendation) => total + recommendation.budget, 0);
  const estimatedRegistrations = selectedChannels.reduce(
    (total, recommendation) => total + recommendation.estimatedRegistrations,
    0,
  );

  return (
    <DashboardShell user={user} title="Campaign Assets" description="Review, regenerate, and approve generated content.">
      {assets.length > 0 && (
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">Approval progress</p>
              <p className="mt-1 text-sm text-slate-500">{approvedCount}/{assets.length} assets approved</p>
              <p className="mt-2 text-xs text-slate-500">Advertisement assets: {adApproved}/{adCount} · Landing page: {landingApproved ? "Approved" : "Pending"} · Registration form: {formApproved ? "Approved" : "Pending"}</p>
            </div>
            <button onClick={() => setConfirmLaunch(true)} disabled={!allRequiredApproved || working === "launch"} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-medium text-white disabled:opacity-50">
              Launch Campaign
            </button>
          </div>
        </section>
      )}
      {notice && <p className="mb-5 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-700">{notice}</p>}
      {launchSummary && (
        <section className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="font-semibold text-emerald-900">Campaign launched successfully</h2>
          <p className="mt-2 text-sm text-emerald-800">The following channels went live:</p>
          <ul className="mt-3 list-disc pl-5 text-sm text-emerald-800">
            {launchSummary.selectedChannels.map((channel) => <li key={channel}>{channel}</li>)}
          </ul>
        </section>
      )}
      {confirmLaunch && campaign && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4">
          <section className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-semibold">Confirm campaign launch</h2>
            <p className="mt-2 text-sm text-slate-500">Review the simulated launch details before proceeding.</p>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Campaign</dt><dd className="font-medium">{campaign.title}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Channels</dt><dd className="text-right font-medium">{selectedChannels.map((item) => item.channelName).join(", ")}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Allocated budget</dt><dd className="font-medium">${selectedBudget.toLocaleString()}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Estimated registrations</dt><dd className="font-medium">{estimatedRegistrations.toLocaleString()}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Approved assets</dt><dd className="font-medium">{approvedCount}</dd></div>
            </dl>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setConfirmLaunch(false)} className="h-10 rounded-lg border border-slate-300 px-4 text-sm">Cancel</button>
              <button onClick={launch} disabled={working === "launch"} className="h-10 rounded-lg bg-slate-950 px-4 text-sm font-medium text-white disabled:opacity-60">
                {working === "launch" ? "Launching..." : "Confirm and Launch"}
              </button>
            </div>
          </section>
        </div>
      )}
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
                {Object.entries(
                  draftContent[asset._id] ??
                  (asset.content && typeof asset.content === "object" && !Array.isArray(asset.content)
                    ? asset.content
                    : {}),
                ).map(([fieldName, value]) => (
                  <div key={fieldName}>
                    <div className="flex justify-between gap-3">
                      <p className="text-xs font-medium capitalize text-slate-600">{fieldName.replaceAll(/([A-Z])/g, " $1")}</p>
                      {typeof value === "string" && getCharacterLimit(asset.channelName, asset.assetType, fieldName) && (
                        <p className="text-xs text-slate-500">
                          {value.length}/{getCharacterLimit(asset.channelName, asset.assetType, fieldName)}
                        </p>
                      )}
                    </div>
                    {typeof value === "string" ? (
                      <textarea
                        value={value}
                        rows={fieldName === "headline" ? 2 : 4}
                        onChange={(event) => setDraftContent((current) => ({
                          ...current,
                          [asset._id]: { ...(current[asset._id] || asset.content), [fieldName]: event.target.value },
                        }))}
                        onInput={() => clearFieldErrors(asset._id, fieldName)}
                        className={`mt-2 w-full rounded-lg border p-3 text-sm ${
                          fieldErrors(asset._id, fieldName).length > 0
                            ? "border-red-500 ring-2 ring-red-100"
                            : "border-slate-300"
                        }`}
                      />
                    ) : Array.isArray(value) ? (
                      <textarea
                        value={value.map(String).join("\n")}
                        rows={4}
                        onChange={(event) => setDraftContent((current) => ({
                          ...current,
                          [asset._id]: {
                            ...(current[asset._id] || asset.content),
                            [fieldName]: event.target.value.split("\n"),
                          },
                        }))}
                        onInput={() => clearFieldErrors(asset._id, fieldName)}
                        className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm"
                      />
                    ) : (
                      <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm">{JSON.stringify(value, null, 2)}</pre>
                    )}
                    {fieldErrors(asset._id, fieldName).map((error, errorIndex) => (
                      <p
                        key={`${asset._id}-${fieldName}-${error.errorType}-${errorIndex}`}
                        className="mt-2 text-xs text-red-600"
                      >
                        {error.errorMessage}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4">
                <button onClick={() => save(asset._id)} disabled={working === asset._id} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm">
                  <Save className="size-4" />
                  Save
                </button>
                <button onClick={() => regenerate(asset._id)} disabled={working === asset._id} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm">
                  <RefreshCcw className="size-4" />
                  Regenerate
                </button>
                <button onClick={() => approve(asset._id)} disabled={working === asset._id || asset.status === "APPROVED" || assetHasValidationErrors(asset)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-950 px-3 text-sm text-white disabled:opacity-60">
                  <CheckCircle2 className="size-4" />
                  {asset.status === "APPROVED" ? "Approved" : "Approve"}
                </button>
                {asset.status !== "REJECTED" && (
                  <button onClick={() => reject(asset._id)} disabled={working === asset._id} className="h-9 px-3 text-sm text-red-600">
                    Reject
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
