import { getApi, postApi } from "@/lib/api-client";
import type {
  Campaign,
  CampaignBriefInput,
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
