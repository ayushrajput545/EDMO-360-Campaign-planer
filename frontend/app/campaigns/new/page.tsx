"use client";

import { AuthenticatedApp } from "@/components/authenticated-app";
import { CampaignBriefPage } from "@/components/campaign-brief-page";

export default function NewCampaignRoute() {
  return (
    <AuthenticatedApp>
      {(user) => <CampaignBriefPage user={user} />}
    </AuthenticatedApp>
  );
}
