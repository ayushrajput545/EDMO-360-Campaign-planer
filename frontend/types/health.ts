export interface HealthStatus {
  status: "ok";
  service: string;
  timestamp: string;
}

export type UserRole = "MARKETING" | "ADMISSIONS";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Campaign {
  _id: string;
  createdBy: string;
  eventType: string;
  program: string;
  title: string;
  eventDate: string;
  eventTime: string;
  audience: string;
  registrationGoal: number;
  totalBudget: number;
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "LAUNCHING" | "LIVE" | "COMPLETED";
  createdAt: string;
  updatedAt: string;
  recommendations?: Recommendation[];
  approvedAt?: string;
}

export interface Recommendation {
  channelName: string;
  audience: string;
  objective: string;
  reason: string;
  budget: number;
  costPerRegistration: number;
  estimatedRegistrations: number;
  selected: boolean;
}

export interface RecommendationSummary {
  selectedBudget: number;
  totalEstimatedRegistrations: number;
  selectedCount: number;
  remainingBudget: number;
  registrationGoal: number;
}

export type AssetStatus = "GENERATED" | "REGENERATING" | "FAILED" | "APPROVED";

export interface ValidationError {
  assetId: string;
  fieldName: string;
  errorType: "CHARACTER_LIMIT" | "PROHIBITED_CLAIM" | "MISSING_CONSENT" | "INVALID_CONSENT";
  errorMessage: string;
  currentLength?: number;
  maximumLength?: number;
}

export interface GeneratedAsset {
  _id: string;
  campaign: string;
  channelName: string;
  assetType: "ADVERTISEMENT_COPY" | "LANDING_PAGE" | "REGISTRATION_FORM";
  status: AssetStatus;
  content: Record<string, unknown>;
  provider: "template" | "gemini";
  approvedAt?: string;
}

export interface RecommendationResponse {
  campaign: Campaign;
  recommendations: Recommendation[];
  summary: RecommendationSummary;
}

export interface CampaignBriefInput {
  eventType: string;
  program: string;
  title: string;
  eventDate: string;
  eventTime: string;
  audience: string;
  registrationGoal: number;
  totalBudget: number;
}
