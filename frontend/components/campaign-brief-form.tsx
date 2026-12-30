"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createCampaign } from "@/services/campaign-service";
import type { CampaignBriefInput } from "@/types/health";
import { ApiError } from "@/lib/api-client";

const initialValues: CampaignBriefInput = {
  eventType: "",
  program: "",
  title: "",
  eventDate: "",
  eventTime: "",
  audience: "",
  registrationGoal: 0,
  totalBudget: 0,
};

export function CampaignBriefForm() {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof CampaignBriefInput, value: string) {
    setValues((current) => ({
      ...current,
      [field]: field === "registrationGoal" || field === "totalBudget" ? Number(value) : value,
    }));
  }

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!values.eventType) nextErrors.eventType = "Select an event type";
    if (!values.program.trim()) nextErrors.program = "Program is required";
    if (!values.title.trim()) nextErrors.title = "Event title is required";
    if (!values.eventDate) nextErrors.eventDate = "Event date is required";
    if (!values.eventTime) nextErrors.eventTime = "Event time is required";
    if (!values.audience.trim()) nextErrors.audience = "Target audience is required";
    if (values.registrationGoal <= 0) nextErrors.registrationGoal = "Goal must be greater than zero";
    if (values.totalBudget < 0) nextErrors.totalBudget = "Budget cannot be negative";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const campaign = await createCampaign(values);
      router.push(`/campaigns/${campaign._id}/recommendations`);
    } catch (reason) {
      setSubmitError(reason instanceof ApiError ? reason.message : "Unable to create campaign");
      setSubmitting(false);
    }
  }

  const fieldClass = "mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-6">
        <h2 className="text-lg font-semibold">Campaign details</h2>
        <p className="mt-1 text-sm text-slate-500">Provide the core information for your campaign brief.</p>
      </div>
      <div className="grid gap-6 p-6 sm:grid-cols-2">
        {[
          ["eventType", "Event type", "select"],
          ["program", "Program", "text"],
          ["title", "Event title", "text"],
          ["eventDate", "Event date", "date"],
          ["eventTime", "Event time", "time"],
          ["audience", "Target audience", "text"],
        ].map(([field, label, type]) => (
          <label key={field} className="block text-sm font-medium">
            {label}
            {type === "select" ? (
              <select
                value={values[field as keyof CampaignBriefInput] as string}
                onChange={(event) => update(field as keyof CampaignBriefInput, event.target.value)}
                className={fieldClass}
              >
                <option value="">Select event type</option>
                <option value="Open House">Open House</option>
                <option value="Virtual Event">Virtual Event</option>
                <option value="Webinar">Webinar</option>
                <option value="Campus Tour">Campus Tour</option>
              </select>
            ) : (
              <input
                type={type}
                value={values[field as keyof CampaignBriefInput] as string}
                onChange={(event) => update(field as keyof CampaignBriefInput, event.target.value)}
                className={fieldClass}
              />
            )}
            {errors[field] && <span className="mt-1 block text-xs text-red-600">{errors[field]}</span>}
          </label>
        ))}
        <label className="block text-sm font-medium">
          Registration goal
          <input type="number" min="1" value={values.registrationGoal || ""} onChange={(event) => update("registrationGoal", event.target.value)} className={fieldClass} />
          {errors.registrationGoal && <span className="mt-1 block text-xs text-red-600">{errors.registrationGoal}</span>}
        </label>
        <label className="block text-sm font-medium">
          Paid advertising budget
          <div className="relative">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-500">$</span>
            <input type="number" min="0" value={values.totalBudget || ""} onChange={(event) => update("totalBudget", event.target.value)} className={`${fieldClass} pl-7`} />
          </div>
          {errors.totalBudget && <span className="mt-1 block text-xs text-red-600">{errors.totalBudget}</span>}
        </label>
      </div>
      {submitError && <p className="mx-6 mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}
      <div className="flex justify-end border-t border-slate-200 p-6">
        <button type="submit" disabled={submitting} className="flex h-11 items-center gap-2 rounded-lg bg-slate-950 px-5 text-sm font-medium text-white disabled:opacity-60">
          {submitting && <LoaderCircle className="size-4 animate-spin" />}
          {submitting ? "Creating campaign..." : "Create campaign"}
        </button>
      </div>
    </form>
  );
}
