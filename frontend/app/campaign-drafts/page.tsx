"use client";

import { AuthenticatedApp } from "@/components/authenticated-app";
import { CampaignDraftsPage } from "@/components/campaign-drafts-page";

export default function CampaignDraftsRoute() {
  return (
    <AuthenticatedApp>
      {(user) => <CampaignDraftsPage user={user} />}
    </AuthenticatedApp>
  );
}
