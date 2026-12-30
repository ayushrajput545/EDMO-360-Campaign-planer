import { RECOMMENDATION_CHANNELS } from "../config/recommendation-channels.js";

export interface RecommendationInput {
  channelName: string;
  audience: string;
  objective: string;
  reason: string;
  budget: number;
  costPerRegistration: number;
  estimatedRegistrations: number;
  selected: boolean;
}

export function generateRecommendations(totalBudget: number): RecommendationInput[] {
  return RECOMMENDATION_CHANNELS.map((channel) => {
    const budget = Math.round(totalBudget * channel.budgetPercentage);
    return {
      channelName: channel.channelName,
      audience: channel.audience,
      objective: channel.objective,
      reason: channel.reason,
      budget,
      costPerRegistration: channel.costPerRegistration,
      estimatedRegistrations: Math.round(budget / channel.costPerRegistration),
      selected: true,
    };
  });
}

export function calculateRecommendations(
  recommendations: RecommendationInput[],
): {
  selectedBudget: number;
  totalEstimatedRegistrations: number;
  selectedCount: number;
} {
  const selected = recommendations.filter((recommendation) => recommendation.selected);
  return {
    selectedBudget: selected.reduce((total, recommendation) => total + recommendation.budget, 0),
    totalEstimatedRegistrations: selected.reduce(
      (total, recommendation) => total + recommendation.estimatedRegistrations,
      0,
    ),
    selectedCount: selected.length,
  };
}
