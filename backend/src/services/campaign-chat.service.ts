import { Campaign } from "../models/campaign.model.js";
import { GeminiChatGenerator } from "./gemini-chat.service.js";
import { generateRecommendations } from "./recommendation.service.js";
import type { ExtractedCampaignBrief } from "../types/chat.js";

function chatGenerator() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Object.assign(new Error("GEMINI_API_KEY is required for campaign chat"), { statusCode: 503 });
  return new GeminiChatGenerator(apiKey, process.env.GEMINI_MODEL || "gemini-3.8-flash");
}

export async function createCampaignFromInstruction(message: string, userId: string) {
  const brief = await chatGenerator().extract(message);
  const eventDate = new Date(brief.eventDate);
  if (
    Number.isNaN(eventDate.getTime()) ||
    brief.registrationGoal < 0 ||
    brief.totalBudget < 0
  ) {
    throw Object.assign(new Error("Gemini returned invalid campaign details"), { statusCode: 422 });
  }

  const campaign = await Campaign.create({
    createdBy: userId,
    eventType: brief.eventType,
    program: brief.program,
    title: brief.title,
    eventDate,
    eventTime: brief.eventTime,
    audience: brief.targetAudience,
    registrationGoal: brief.registrationGoal,
    totalBudget: brief.totalBudget,
    status: "DRAFT",
    recommendations: generateRecommendations(brief.totalBudget),
  });

  return { brief, campaign };
}
