"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { login } from "@/services/auth-service";
import { ApiError } from "@/lib/api-client";

export function LoginPanel({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [email, setEmail] = useState("marketing@connected.example.edu");
  const [password, setPassword] = useState("MarketingDemo!2026");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      onAuthenticated();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <p className="text-sm font-semibold text-indigo-600">EDMO 360</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sign in to Campaign Planner</h1>
          <p className="mt-2 text-sm text-slate-500">Use your organization account to continue.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              setEmail("marketing@connected.example.edu");
              setPassword("MarketingDemo!2026");
              setError("");
            }}
            className="w-full cursor-pointer rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-left text-xs text-indigo-900 transition-colors hover:border-indigo-400 hover:bg-indigo-100 hover:text-indigo-950"
          >
            <span className="block font-semibold">Use development marketing credentials</span>
            <span className="mt-1 block">Email: marketing@connected.example.edu</span>
            <span className="mt-1 block">Password: MarketingDemo!2026</span>
            <span className="mt-2 block font-medium">Click to fill the form</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("admissions@connected.example.edu");
              setPassword("AdmissionsDemo!2026");
              setError("");
            }}
            className="w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-100 hover:text-slate-950"
          >
            <span className="block font-semibold">Use development admissions credentials</span>
            <span className="mt-1 block">Email: admissions@connected.example.edu</span>
            <span className="mt-1 block">Password: AdmissionsDemo!2026</span>
            <span className="mt-2 block font-medium">Click to fill the form</span>
          </button>
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 font-medium text-white disabled:opacity-60"
          >
            {submitting && <LoaderCircle className="size-4 animate-spin" />}
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
