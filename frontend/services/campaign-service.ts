import { getApi, postApi, putApi } from "@/lib/api-client";
import type {
  Campaign,
  CampaignBriefInput,
  GeneratedAsset,
  Recommendation,
  RecommendationResponse,
  RecommendationSummary,
  AuditLog,
  LaunchSummary,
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
  return postApi<Campaign>(`/api/campaigns/${campaignId}/approve`, { confirmed: true });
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
  return postApi<GeneratedAsset>(`/api/campaigns/${campaignId}/assets/${assetId}/approve`, { confirmed: true });
}

export function updateCampaignAsset(
  campaignId: string,
  assetId: string,
  content: Record<string, unknown>,
): Promise<GeneratedAsset> {
  return putApi<GeneratedAsset>(`/api/campaigns/${campaignId}/assets/${assetId}`, { content });
}

export function rejectCampaignAsset(campaignId: string, assetId: string): Promise<GeneratedAsset> {
  return postApi<GeneratedAsset>(`/api/campaigns/${campaignId}/assets/${assetId}/reject`, {});
}

export function launchCampaign(campaignId: string): Promise<{ campaign: Campaign; launchSummary: LaunchSummary }> {
  return postApi<{ campaign: Campaign; launchSummary: LaunchSummary }>(`/api/campaigns/${campaignId}/launch`, { confirmed: true });
}

export function fetchActivityLogs(): Promise<AuditLog[]> {
  return getApi<AuditLog[]>("/api/campaigns/activity");
}

export function createCampaignFromChat(message: string): Promise<{
  message: string;
  campaign: Campaign;
  brief: {
    eventType: string;
    program: string;
    title: string;
    eventDate: string;
    eventTime: string;
    targetAudience: string;
    registrationGoal: number;
    totalBudget: number;
  };
}> {
  return postApi("/api/chat/campaigns", { message });
}
