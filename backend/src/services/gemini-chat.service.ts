import { GoogleGenAI } from "@google/genai";
import type { CampaignChatGenerator, ExtractedCampaignBrief } from "../types/chat.js";

export class GeminiChatGenerator implements CampaignChatGenerator {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  async extract(message: string): Promise<ExtractedCampaignBrief> {
    const prompt = `Extract campaign planning details from this instruction:
"${message}"

Return only valid JSON with:
{
  "eventType": "string",
  "program": "string",
  "title": "string",
  "eventDate": "YYYY-MM-DD",
  "eventTime": "HH:mm",
  "targetAudience": "string",
  "registrationGoal": number,
  "totalBudget": number
}

Use a future year if omitted. Use "To be confirmed" for eventTime only when omitted. Use "Prospective students" as targetAudience when omitted. Use 100 registrationGoal when omitted. Do not invent a budget; totalBudget must be null when omitted. Do not include markdown or code fences.`;

    const response = await this.client.models.generateContent({
      model: this.model,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    const parsed = JSON.parse(response.text || "{}") as Partial<ExtractedCampaignBrief>;
    if (
      typeof parsed.eventType !== "string" ||
      typeof parsed.program !== "string" ||
      typeof parsed.title !== "string" ||
      typeof parsed.eventDate !== "string" ||
      typeof parsed.eventTime !== "string" ||
      typeof parsed.targetAudience !== "string" ||
      typeof parsed.registrationGoal !== "number" ||
      typeof parsed.totalBudget !== "number"
    ) {
      throw new Error("Gemini did not return a complete campaign brief");
    }
    return parsed as ExtractedCampaignBrief;
  }
}
