"use client";

import { AuthenticatedApp } from "@/components/authenticated-app";
import { CampaignsPage } from "@/components/campaigns-page";

export default function CampaignsRoute() {
  return (
    <AuthenticatedApp>
      {(user) => <CampaignsPage user={user} />}
    </AuthenticatedApp>
  );
}
