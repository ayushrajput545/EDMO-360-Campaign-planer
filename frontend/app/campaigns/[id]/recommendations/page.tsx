"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AuthenticatedApp } from "@/components/authenticated-app";
import { RecommendationPage } from "@/components/recommendation-page";

function RecommendationContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  return (
    <AuthenticatedApp>
      {(user) => <RecommendationPage user={user} campaignId={id} />}
    </AuthenticatedApp>
  );
}

export default function RecommendationRoute() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-slate-50" />}>
      <RecommendationContent />
    </Suspense>
  );
}
