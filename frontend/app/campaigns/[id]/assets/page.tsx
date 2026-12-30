"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { AuthenticatedApp } from "@/components/authenticated-app";
import { CampaignAssetsPage } from "@/components/campaign-assets-page";

function AssetContent() {
  const params = useParams<{ id: string }>();
  return (
    <AuthenticatedApp>
      {(user) => <CampaignAssetsPage user={user} campaignId={params.id} />}
    </AuthenticatedApp>
  );
}

export default function CampaignAssetsRoute() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-slate-50" />}>
      <AssetContent />
    </Suspense>
  );
}
