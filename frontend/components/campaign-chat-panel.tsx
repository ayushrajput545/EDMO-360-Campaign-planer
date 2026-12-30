"use client";

import { useState, type FormEvent } from "react";
import { Bot, LoaderCircle, Send } from "lucide-react";
import {
  approveCampaign,
  approveCampaignAsset,
  createCampaignFromChat,
  fetchCampaignAssets,
  generateCampaignAssets,
  launchCampaign,
} from "@/services/campaign-service";
import type { Campaign, GeneratedAsset } from "@/types/health";

export function CampaignChatPanel() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [assets, setAssets] = useState<GeneratedAsset[]>([]);
  const [summary, setSummary] = useState("");
  const [confirmPlan, setConfirmPlan] = useState(false);
  const [pendingAsset, setPendingAsset] = useState<GeneratedAsset | null>(null);
  const [confirmLaunch, setConfirmLaunch] = useState(false);
  const [launchedChannels, setLaunchedChannels] = useState<string[]>([]);

  const predefinedQuestions = [
    "Plan a webinar for the Online MBA on January 14 with a $4,000 budget.",
    "Create an open house campaign for Computer Science with a $2,500 budget.",
    "Plan a virtual admissions event for undergraduate students with a $3,000 budget.",
  ];

  async function executeInstruction(instruction: string) {
    if (!instruction.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await createCampaignFromChat(instruction);
      setCampaign(result.campaign);
      setSummary(result.message);
      setAssets([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to interpret campaign instruction");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await executeInstruction(message);
  }

  async function approvePlan() {
    if (!campaign) return;
    setBusy(true);
    setError("");
    try {
      const approved = await approveCampaign(campaign._id);
      setCampaign(approved);
      setAssets(await generateCampaignAssets(campaign._id));
      setConfirmPlan(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to approve campaign plan");
    } finally {
      setBusy(false);
    }
  }

  async function approveAsset() {
    if (!campaign || !pendingAsset) return;
    setBusy(true);
    setError("");
    try {
      const updated = await approveCampaignAsset(campaign._id, pendingAsset._id);
      setAssets((current) => current.map((asset) => asset._id === updated._id ? updated : asset));
      setPendingAsset(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to approve asset");
    } finally {
      setBusy(false);
    }
  }

  async function launch() {
    if (!campaign) return;
    setBusy(true);
    setError("");
    try {
      const result = await launchCampaign(campaign._id);
      setLaunchedChannels(result.launchSummary.selectedChannels);
      setConfirmLaunch(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to launch campaign");
    } finally {
      setBusy(false);
    }
  }

  async function refreshAssets() {
    if (!campaign) return;
    setAssets(await fetchCampaignAssets(campaign._id));
  }

  const approvedAssets = assets.filter((asset) => asset.status === "APPROVED").length;
  const allAssetsApproved = assets.length > 0 && approvedAssets === assets.length;

  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 p-5">
        <div className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
          <Bot className="size-5" />
        </div>
        <div>
          <h2 className="font-semibold">Campaign AI Assistant</h2>
          <p className="text-sm text-slate-500">Create a campaign brief using plain English.</p>
        </div>
      </div>
      <div className="p-5">
        <div className="mb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Suggested instructions</p>
          <div className="flex flex-col gap-2">
            {predefinedQuestions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={busy}
                onClick={() => {
                  setMessage(question);
                  void executeInstruction(question);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900 disabled:opacity-60"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
        <form onSubmit={submit} className="flex gap-3">
          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Plan a webinar for the Online MBA on January 14 with a $4,000 budget."
            className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500"
          />
          <button type="submit" disabled={busy || !message.trim()} className="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-950 text-white disabled:opacity-50">
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </form>
        {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {campaign && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-medium">{summary}</p>
            <p className="mt-2 text-sm"><span className="font-semibold">{campaign.title}</span> · {campaign.program} · {campaign.eventType}</p>
            <p className="mt-1 text-xs text-slate-500">Budget: ${campaign.totalBudget.toLocaleString()} · Goal: {campaign.registrationGoal} registrations</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`/campaigns/${campaign._id}/recommendations`} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium">View recommendations</a>
              {campaign.status === "DRAFT" && (
                <button onClick={() => setConfirmPlan(true)} className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-medium text-white">Review & approve plan</button>
              )}
              {campaign.status === "APPROVED" && assets.length === 0 && (
                <button onClick={refreshAssets} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium">Refresh assets</button>
              )}
            </div>
          </div>
        )}
        {confirmPlan && campaign && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold">Confirm campaign plan approval</p>
            <p className="mt-1 text-sm text-amber-900">{campaign.title} · ${campaign.totalBudget.toLocaleString()} · {campaign.recommendations?.length || 0} channels</p>
            <button onClick={approvePlan} disabled={busy} className="mt-3 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white">Confirm approval</button>
          </div>
        )}
        {assets.length > 0 && (
          <div className="mt-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">{approvedAssets}/{assets.length} assets approved</p>
              {allAssetsApproved && (
                <button onClick={() => setConfirmLaunch(true)} className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-medium text-white">Review launch</button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {assets.map((asset) => (
                <article key={asset._id} className="rounded-lg border border-slate-200 p-3">
                  <p className="text-xs font-semibold text-indigo-600">{asset.channelName}</p>
                  <p className="mt-1 text-sm">{asset.assetType.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-xs text-slate-500">{asset.status}</p>
                  {asset.status !== "APPROVED" && (
                    <button onClick={() => setPendingAsset(asset)} className="mt-3 text-xs font-semibold text-indigo-600">Request approval</button>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
        {pendingAsset && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold">Confirm asset approval</p>
            <p className="mt-1 text-sm text-amber-900">{pendingAsset.channelName} · {pendingAsset.assetType.replaceAll("_", " ")}</p>
            <button onClick={approveAsset} disabled={busy} className="mt-3 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white">Confirm approval</button>
          </div>
        )}
        {confirmLaunch && campaign && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold">Confirm campaign launch</p>
            <p className="mt-1 text-sm text-amber-900">{campaign.title} · ${campaign.totalBudget.toLocaleString()} · {campaign.recommendations?.filter((item) => item.selected).map((item) => item.channelName).join(", ")}</p>
            <button onClick={launch} disabled={busy} className="mt-3 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white">Confirm launch</button>
          </div>
        )}
        {launchedChannels.length > 0 && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="font-semibold text-emerald-900">Campaign launched</p>
            <p className="mt-1 text-sm text-emerald-800">{launchedChannels.join(", ")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
