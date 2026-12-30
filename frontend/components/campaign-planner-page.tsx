"use client";

import { Activity, Bot, Layers3, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHealthStatus } from "@/hooks/use-health-status";

const features: Array<{ Icon: LucideIcon; title: string; description: string }> = [
  {
    Icon: Workflow,
    title: "Workflow-first",
    description: "Organize campaigns into clear, reusable execution stages.",
  },
  {
    Icon: Bot,
    title: "AI-ready",
    description: "A clean integration boundary prepared for Gemini in a later phase.",
  },
  {
    Icon: Layers3,
    title: "Scalable foundation",
    description: "Strictly typed frontend and backend applications.",
  },
];

export function CampaignPlannerPage() {
  const health = useHealthStatus();

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-center gap-3 text-sm font-medium text-cyan-300">
          <Layers3 className="size-5" />
          EDMO 360
        </div>
        <section className="mt-16 grid gap-10 lg:grid-cols-[1fr_420px] lg:items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-slate-400">Campaign Planner</p>
            <h1 className="mt-5 max-w-2xl text-5xl font-semibold tracking-tight sm:text-6xl">
              Plan every campaign from signal to execution.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              A production-ready foundation for campaign strategy, workflows, and AI-assisted planning.
            </p>
            <Button className="mt-8" size="lg">
              Start planning
            </Button>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="flex items-center gap-3">
              <Activity className="size-5 text-emerald-400" />
              <h2 className="font-semibold">System status</h2>
            </div>
            <div className="mt-5 rounded-2xl bg-black/30 p-4 text-sm">
              {health.status === "loading" && "Checking API..."}
              {health.status === "ready" && (
                <span className="text-emerald-300">API online · {health.data.service}</span>
              )}
              {health.status === "error" && (
                <span className="text-amber-300">API unavailable · {health.error}</span>
              )}
            </div>
          </div>
        </section>
        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-white/10 p-6">
              <Icon className="size-5 text-cyan-300" />
              <h2 className="mt-5 font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
