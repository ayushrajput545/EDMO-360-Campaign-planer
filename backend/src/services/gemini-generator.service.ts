import { GoogleGenAI } from "@google/genai";
import type {
  GenerationContext,
  GeneratedAssetContent,
  TextGenerator,
  AssetType,
} from "../types/content-generation.js";

const assetTypes = ["ADVERTISEMENT_COPY", "LANDING_PAGE", "REGISTRATION_FORM"] as const;

export class GeminiGenerator implements TextGenerator {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(apiKey: string, model: string) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  async generate(
    context: GenerationContext,
    channelName: string,
    assetType?: AssetType,
  ): Promise<GeneratedAssetContent> {
    const prompt = `Generate professional US university marketing assets for channel "${channelName}".
Return only valid JSON matching:
{
 "assetType": "ADVERTISEMENT_COPY" | "LANDING_PAGE" | "REGISTRATION_FORM",
 "channelName": "${channelName}",
 "content": {}
}
Context: ${JSON.stringify(context)}
Rules:
- Suitable for university marketing.
- Do not guarantee admission, employment, salary, rankings, or accreditation.
- Do not invent institutional facts.
- Respect channel-specific content requirements.
- Include an advertisement headline, primary text, description, CTA; landing page sections; or registration form fields and mandatory email consent.
- Do not include markdown or code fences.
${assetType ? `Generate exactly assetType "${assetType}".` : `Use assetType one of ${assetTypes.join(", ")}.`}`;

    const response = await this.client.models.generateContent({
      model: this.model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}") as Partial<GeneratedAssetContent>;
    if (
      !assetTypes.includes(parsed.assetType as (typeof assetTypes)[number]) ||
      parsed.channelName !== channelName ||
      !parsed.content ||
      typeof parsed.content !== "object"
    ) {
      throw new Error("Gemini returned an invalid asset structure");
    }
    return parsed as GeneratedAssetContent;
  }
}
