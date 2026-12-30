import { getApi, postApi } from "@/lib/api-client";
import type {
  Campaign,
  CampaignBriefInput,
  GeneratedAsset,
  Recommendation,
  RecommendationResponse,
  RecommendationSummary,
} from "@/types/health";

export function fetchCampaigns(): Promise<Campaign[]> {
  return getApi<Campaign[]>("/api/campaigns");
}

export function createCampaign(input: CampaignBriefInput): Promise<Campaign> {
  return postApi<Campaign>("/api/campaigns", input);
}

export function fetchRecommendations(campaignId: string): Promise<RecommendationResponse> {
  return getApi<RecommendationResponse>(`/api/campaigns/${campaignId}/recommendations`);
}

export function saveRecommendations(
  campaignId: string,
  recommendations: Recommendation[],
): Promise<{ recommendations: Recommendation[]; summary: RecommendationSummary }> {
  return postApi(`/api/campaigns/${campaignId}/recommendations`, { recommendations });
}

export function approveCampaign(campaignId: string): Promise<Campaign> {
  return postApi<Campaign>(`/api/campaigns/${campaignId}/approve`, {});
}

export function fetchCampaignAssets(campaignId: string): Promise<GeneratedAsset[]> {
  return getApi<GeneratedAsset[]>(`/api/campaigns/${campaignId}/assets`);
}

export function generateCampaignAssets(campaignId: string): Promise<GeneratedAsset[]> {
  return postApi<GeneratedAsset[]>(`/api/campaigns/${campaignId}/assets/generate`, {});
}

export function regenerateCampaignAsset(campaignId: string, assetId: string): Promise<GeneratedAsset> {
  return postApi<GeneratedAsset>(`/api/campaigns/${campaignId}/assets/${assetId}/regenerate`, {});
}

export async function approveCampaignAsset(
  campaignId: string,
  assetId: string,
): Promise<GeneratedAsset> {
  return postApi<GeneratedAsset>(`/api/campaigns/${campaignId}/assets/${assetId}/approve`, {});
}
