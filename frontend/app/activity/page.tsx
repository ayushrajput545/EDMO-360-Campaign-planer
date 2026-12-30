"use client";

import { AuthenticatedApp } from "@/components/authenticated-app";
import { ActivityLogsPage } from "@/components/activity-logs-page";

export default function ActivityRoute() {
  return (
    <AuthenticatedApp>
      {(user) => <ActivityLogsPage user={user} />}
    </AuthenticatedApp>
  );
}
