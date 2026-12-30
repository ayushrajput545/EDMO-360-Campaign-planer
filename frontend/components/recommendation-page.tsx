"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  approveCampaign,
  fetchRecommendations,
  saveRecommendations,
} from "@/services/campaign-service";
import type { AuthUser, Recommendation } from "@/types/health";

export function RecommendationPage({ user, campaignId }: { user: AuthUser; campaignId: string }) {
  const router = useRouter();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [campaignBudget, setCampaignBudget] = useState(0);
  const [registrationGoal, setRegistrationGoal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchRecommendations(campaignId)
      .then((response) => {
        if (!active) return;
        setRecommendations(response.recommendations);
        setCampaignBudget(response.campaign.totalBudget);
        setRegistrationGoal(response.campaign.registrationGoal);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load recommendations");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignId]);

  const summary = useMemo(() => {
    const selected = recommendations.filter((recommendation) => recommendation.selected);
    const selectedBudget = selected.reduce((total, recommendation) => total + recommendation.budget, 0);
    const estimatedRegistrations = selected.reduce(
      (total, recommendation) => total + recommendation.estimatedRegistrations,
      0,
    );
    return {
      selectedBudget,
      remainingBudget: campaignBudget - selectedBudget,
      estimatedRegistrations,
      goalPercentage: registrationGoal > 0 ? Math.round((estimatedRegistrations / registrationGoal) * 100) : 0,
    };
  }, [campaignBudget, recommendations, registrationGoal]);

  function updateBudget(index: number, value: string) {
    const budget = Math.max(0, Number(value) || 0);
    setRecommendations((current) =>
      current.map((recommendation, recommendationIndex) =>
        recommendationIndex === index
          ? {
              ...recommendation,
              budget,
              estimatedRegistrations: Math.round(budget / recommendation.costPerRegistration),
            }
          : recommendation,
      ),
    );
  }

  async function handleApprove() {
    setError("");
    if (summary.selectedBudget > campaignBudget) {
      setError("Selected budget exceeds the campaign budget.");
      return;
    }
    if (!recommendations.some((recommendation) => recommendation.selected)) {
      setError("Select at least one recommendation.");
      return;
    }

    setSaving(true);
    try {
      if (!window.confirm("Confirm approval of this campaign plan?")) {
        setSaving(false);
        return;
      }
      await saveRecommendations(campaignId, recommendations);
      await approveCampaign(campaignId);
      router.push("/campaign-drafts");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to approve campaign plan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell user={user} title="Campaign Recommendations" description="Adjust channel budgets and approve the plan.">
      {loading ? (
        <div className="flex h-60 items-center justify-center"><LoaderCircle className="size-6 animate-spin" /></div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              ["Selected budget", `$${summary.selectedBudget.toLocaleString()}`],
              ["Remaining budget", `$${summary.remainingBudget.toLocaleString()}`],
              ["Budget utilization", `${campaignBudget > 0 ? Math.round((summary.selectedBudget / campaignBudget) * 100) : 0}%`],
              ["Estimated registrations", summary.estimatedRegistrations.toLocaleString()],
              ["Goal achievement", `${summary.goalPercentage}%`],
            ].map(([label, value]) => (
              <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-2 text-xl font-semibold">{value}</p>
              </article>
            ))}
          </div>
          {summary.remainingBudget < 0 && (
            <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Selected budget cannot exceed the campaign budget.</p>
          )}
          {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <section className="mt-6 grid gap-4 lg:grid-cols-2">
            {recommendations.map((recommendation, index) => (
              <article key={recommendation.channelName} className={`rounded-xl border bg-white p-5 shadow-sm ${recommendation.selected ? "border-indigo-300" : "border-slate-200"}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-semibold">{recommendation.channelName}</h2>
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-indigo-600">{recommendation.objective}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setRecommendations((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, selected: !item.selected } : item,
                        ),
                      )
                    }
                    className={`grid size-7 place-items-center rounded-md border ${recommendation.selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300"}`}
                    aria-label={`${recommendation.selected ? "Deselect" : "Select"} ${recommendation.channelName}`}
                  >
                    {recommendation.selected && <Check className="size-4" />}
                  </button>
                </div>
                <p className="mt-4 text-sm leading-6 text-slate-600">{recommendation.reason}</p>
                <p className="mt-3 text-xs text-slate-500">Audience: {recommendation.audience}</p>
                <div className="mt-5 grid grid-cols-2 gap-4">
                  <label className="text-xs font-medium text-slate-600">
                    Suggested budget
                    <input
                      type="number"
                      min="0"
                      value={recommendation.budget}
                      disabled={!recommendation.selected}
                      onChange={(event) => updateBudget(index, event.target.value)}
                      className="mt-2 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100"
                    />
                  </label>
                  <div>
                    <p className="text-xs font-medium text-slate-600">Cost per registration</p>
                    <p className="mt-3 text-sm font-semibold">${recommendation.costPerRegistration}</p>
                  </div>
                </div>
                <div className="mt-4 flex justify-between border-t border-slate-100 pt-4 text-sm">
                  <span className="text-slate-500">Estimated registrations</span>
                  <span className="font-semibold">{recommendation.estimatedRegistrations}</span>
                </div>
              </article>
            ))}
          </section>
          <div className="sticky bottom-4 mt-6 flex justify-end rounded-xl border border-slate-200 bg-white p-4 shadow-md">
            <button
              type="button"
              disabled={saving || summary.remainingBudget < 0}
              onClick={handleApprove}
              className="flex h-11 items-center gap-2 rounded-lg bg-slate-950 px-5 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving && <LoaderCircle className="size-4 animate-spin" />}
              Approve Campaign Plan
            </button>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
