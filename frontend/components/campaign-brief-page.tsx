"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { CampaignBriefForm } from "@/components/campaign-brief-form";
import type { AuthUser } from "@/types/health";

export function CampaignBriefPage({ user }: { user: AuthUser }) {
  return (
    <DashboardShell
      user={user}
      title="Create Campaign"
      description="Build a campaign brief to prepare for execution."
    >
      <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
        <ArrowLeft className="size-4" />
        Back to overview
      </Link>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight">Campaign brief</h2>
        <p className="mt-2 text-sm text-slate-500">Capture your event goals, audience, and budget.</p>
      </div>
      <CampaignBriefForm />
    </DashboardShell>
  );
}
