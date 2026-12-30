export interface LaunchAsset {
  channelName: string;
  assetType: string;
  status: string;
}

export interface LaunchRecommendation {
  channelName: string;
  selected: boolean;
}

export function isCampaignAlreadyLaunched(status: string): boolean {
  return status === "LAUNCHED" || status === "LIVE";
}

export function getLaunchBlockers(
  campaignStatus: string,
  recommendations: LaunchRecommendation[],
  assets: LaunchAsset[],
): string[] {
  if (campaignStatus !== "APPROVED") {
    return ["Campaign plan must be approved"];
  }

  const selectedChannels = recommendations
    .filter((recommendation) => recommendation.selected)
    .map((recommendation) => recommendation.channelName);
  const missing = selectedChannels.flatMap((channelName) =>
    ["ADVERTISEMENT_COPY", "LANDING_PAGE", "REGISTRATION_FORM"]
      .filter((assetType) =>
        !assets.some((asset) =>
          asset.channelName === channelName &&
          asset.assetType === assetType &&
          asset.status === "APPROVED",
        ),
      )
      .map((assetType) => `${channelName}: ${assetType}`),
  );
  return missing;
}
