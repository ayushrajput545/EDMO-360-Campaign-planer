import { Campaign } from "../models/campaign.model.js";
import { GeneratedAsset } from "../models/generated-asset.model.js";
import type { GenerationContext } from "../types/content-generation.js";
import { getTextGenerator } from "./text-generator.service.js";
import { TemplateGenerator } from "./template-generator.service.js";
import { validateAsset } from "./content-validation.service.js";

export async function generateCampaignAssets(
  campaignId: string,
  userId: string,
): Promise<Awaited<ReturnType<typeof GeneratedAsset.find>>> {
  const campaign = await Campaign.findOne({ _id: campaignId, createdBy: userId });
  if (!campaign) throw Object.assign(new Error("Campaign not found"), { statusCode: 404 });
  if (campaign.status !== "APPROVED") {
    throw Object.assign(new Error("Assets can only be generated for approved campaign plans"), { statusCode: 400 });
  }

  const selectedChannels = campaign.recommendations
    .filter((recommendation) => recommendation.selected)
    .map((recommendation) => recommendation.channelName);
  const context: GenerationContext = {
    eventType: campaign.eventType,
    program: campaign.program,
    eventTitle: campaign.title,
    eventDate: campaign.eventDate.toISOString(),
    eventTime: campaign.eventTime,
    targetAudience: campaign.audience,
    registrationGoal: campaign.registrationGoal,
    totalBudget: campaign.totalBudget,
    selectedChannels,
  };

  const provider = getTextGenerator();
  const assets = [];

  const assetTypes = ["ADVERTISEMENT_COPY", "LANDING_PAGE", "REGISTRATION_FORM"] as const;

  for (const channelName of selectedChannels) {
    for (const assetType of assetTypes) {
    let generated;
    let providerName: "template" | "gemini" = "template";
    try {
      generated = await provider.generate(context, channelName, assetType);
      providerName = process.env.TEXT_GENERATION_PROVIDER === "gemini" && process.env.GEMINI_API_KEY
        ? "gemini"
        : "template";
    } catch (error) {
      const template = new TemplateGenerator();
      generated = await template.generate(context, channelName, assetType);
      providerName = "template";
      console.error(`Generation failed for ${channelName}; template fallback used.`, error);
    }

    const validationErrors = validateAsset({
      _id: campaign._id,
      channelName,
      assetType: generated.assetType,
      content: generated.content,
    });
    const savedAsset = await GeneratedAsset.findOneAndUpdate(
        { campaign: campaign._id, channelName, assetType: generated.assetType },
        {
          campaign: campaign._id,
          channelName,
          assetType: generated.assetType,
          status: "DRAFT",
          content: generated.content,
          provider: providerName,
          validationErrors,
          errorMessage: validationErrors.length > 0 ? "Generated content failed validation" : undefined,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    savedAsset.validationErrors = validateAsset(savedAsset);
    await savedAsset.save();
    assets.push(savedAsset);
    }
  }

  return assets;
}

export async function regenerateCampaignAsset(
  campaignId: string,
  userId: string,
  assetId: string,
): Promise<unknown> {
  const campaign = await Campaign.findOne({ _id: campaignId, createdBy: userId });
  if (!campaign || campaign.status !== "APPROVED") {
    throw Object.assign(new Error("Approved campaign not found"), { statusCode: 404 });
  }

  const existing = await GeneratedAsset.findOne({ _id: assetId, campaign: campaign._id });
  if (!existing) throw Object.assign(new Error("Asset not found"), { statusCode: 404 });

  const context: GenerationContext = {
    eventType: campaign.eventType,
    program: campaign.program,
    eventTitle: campaign.title,
    eventDate: campaign.eventDate.toISOString(),
    eventTime: campaign.eventTime,
    targetAudience: campaign.audience,
    registrationGoal: campaign.registrationGoal,
    totalBudget: campaign.totalBudget,
    selectedChannels: campaign.recommendations.filter((item) => item.selected).map((item) => item.channelName),
  };

  const provider = getTextGenerator();
  let result;
  let providerName: "template" | "gemini" = "template";
  try {
    result = await provider.generate(context, existing.channelName, existing.assetType);
    providerName = process.env.TEXT_GENERATION_PROVIDER === "gemini" && process.env.GEMINI_API_KEY
      ? "gemini"
      : "template";
  } catch (error) {
    result = await new TemplateGenerator().generate(context, existing.channelName, existing.assetType);
    providerName = "template";
    console.error(`Regeneration failed for ${existing.channelName}; template fallback used.`, error);
  }
  existing.status = "DRAFT";
  existing.approvedAt = undefined;
  existing.content = result.content;
  existing.assetType = result.assetType;
  existing.provider = providerName;
  existing.validationErrors = validateAsset(existing);
  existing.errorMessage = existing.validationErrors.length > 0 ? "Generated content failed validation" : undefined;
  await existing.save();
  return existing;
}

