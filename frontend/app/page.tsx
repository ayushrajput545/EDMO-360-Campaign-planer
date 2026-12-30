"use client";

import { AuthenticatedApp } from "@/components/authenticated-app";
import { CampaignDashboard } from "@/components/campaign-dashboard";

export default function Home() {
  return (
    <AuthenticatedApp>
      {(user) => <CampaignDashboard user={user} />}
    </AuthenticatedApp>
  );
}
