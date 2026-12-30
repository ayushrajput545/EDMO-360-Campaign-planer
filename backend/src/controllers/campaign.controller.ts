import type { Request, Response } from "express";
import { Campaign } from "../models/campaign.model.js";
import { GeneratedAsset } from "../models/generated-asset.model.js";
import { AuditLog } from "../models/audit-log.model.js";
import { User } from "../models/user.model.js";
import { calculateRecommendations, generateRecommendations } from "../services/recommendation.service.js";
import { generateCampaignAssets, regenerateCampaignAsset } from "../services/content-generation.service.js";
import { validateAsset } from "../services/content-validation.service.js";
import { createAuditLog } from "../services/audit-log.service.js";
import { getLaunchBlockers, isCampaignAlreadyLaunched } from "../services/campaign-launch.service.js";
import type { NextFunction } from "express";

type AsyncController = (request: Request, response: Response, next: NextFunction) => Promise<void>;

export function asyncController(handler: AsyncController) {
  return (request: Request, response: Response, next: NextFunction): void => {
    void (async () => {
      try {
        await handler(request, response, next);
      } catch (error: unknown) {
        next(error);
      }
    })();
  };
}

export const createCampaign = asyncController(async (request, response) => {
  const body = request.body as Record<string, unknown>;
  const requiredStrings = ["eventType", "program", "title", "eventTime", "audience"];
  const missingString = requiredStrings.some((key) => typeof body[key] !== "string" || (body[key] as string).trim() === "");
  const eventDate = typeof body.eventDate === "string" ? new Date(body.eventDate) : null;
  const registrationGoal = body.registrationGoal;
  const totalBudget = body.totalBudget;
  if (missingString || !eventDate || Number.isNaN(eventDate.getTime()) || typeof registrationGoal !== "number" || registrationGoal < 0 || typeof totalBudget !== "number" || totalBudget < 0) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid campaign details" } });
    return;
  }
  const campaign = await Campaign.create({ ...body, eventDate, createdBy: request.user?.id });
  response.status(201).json({ success: true, data: campaign });
});

export const listCampaigns = asyncController(async (_request, response) => {
  response.json({ success: true, data: await Campaign.find().sort({ createdAt: -1 }) });
});

export const getRecommendations = asyncController(async (request, response) => {
  const campaign = await Campaign.findOne({ _id: request.params.id, createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  if (campaign.recommendations.length === 0) {
    campaign.set("recommendations", generateRecommendations(campaign.totalBudget));
    await campaign.save();
  }
  const summary = calculateRecommendations(campaign.recommendations);
  response.json({ success: true, data: { campaign, recommendations: campaign.recommendations, summary: { ...summary, remainingBudget: campaign.totalBudget - summary.selectedBudget, registrationGoal: campaign.registrationGoal } } });
});

export const saveRecommendations = asyncController(async (request, response) => {
  const campaign = await Campaign.findOne({ _id: request.params.id, createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  const recommendations = request.body.recommendations as Array<{ channelName?: string; budget?: number; selected?: boolean }> | undefined;
  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Recommendations are required" } });
    return;
  }
  const updated = recommendations.map((item) => {
    const existing = campaign.recommendations.find((recommendation) => recommendation.channelName === item.channelName);
    if (!existing) throw new Error("Unknown recommendation channel");
    if (typeof item.budget !== "number" || item.budget < 0 || typeof item.selected !== "boolean") throw new Error("Invalid recommendation selection or budget");
    return { ...existing.toObject(), budget: item.budget, estimatedRegistrations: Math.round(item.budget / existing.costPerRegistration), selected: item.selected };
  });
  const summary = calculateRecommendations(updated);
  if (summary.selectedBudget > campaign.totalBudget) {
    response.status(400).json({ success: false, error: { code: "BUDGET_EXCEEDED", message: "Selected budget exceeds campaign budget" } });
    return;
  }
  campaign.set("recommendations", updated);
  await campaign.save();
  response.json({ success: true, data: { recommendations: campaign.recommendations, summary } });
});

export const approveCampaignPlan = asyncController(async (request, response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({ success: false, error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to approve the campaign plan" } });
    return;
  }
  const campaign = await Campaign.findOne({ _id: request.params.id, createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  const summary = calculateRecommendations(campaign.recommendations);
  if (summary.selectedCount === 0 || summary.selectedBudget > campaign.totalBudget) {
    response.status(400).json({ success: false, error: { code: "INVALID_PLAN", message: "Campaign plan is not approvable" } });
    return;
  }
  campaign.status = "APPROVED";
  campaign.approvedAt = new Date();
  await campaign.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({ userId: request.user!.id, userEmail: actor?.email || "unknown", action: "CAMPAIGN_PLAN_APPROVED", campaignId: campaign._id, metadata: { campaignTitle: campaign.title } });
  response.json({ success: true, data: campaign });
});

export const generateAssets = asyncController(async (request, response) => {
  response.status(201).json({ success: true, data: await generateCampaignAssets(String(request.params.id), request.user!.id) });
});

export const listAssets = asyncController(async (request, response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  response.json({ success: true, data: await GeneratedAsset.find({ campaign: campaign._id }).sort({ channelName: 1, assetType: 1 }) });
});

export const regenerateAsset = asyncController(async (request, response) => {
  const asset = await regenerateCampaignAsset(String(request.params.id), request.user!.id, String(request.params.assetId));
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({ userId: request.user!.id, userEmail: actor?.email || "unknown", action: "ASSET_REGENERATED", campaignId: String(request.params.id), assetId: String(request.params.assetId), metadata: { channelName: asset && typeof asset === "object" && "channelName" in asset ? asset.channelName : undefined } });
  response.json({ success: true, data: asset });
});

export const approveAsset = asyncController(async (request, response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({ success: false, error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to approve this asset" } });
    return;
  }
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  const asset = campaign ? await GeneratedAsset.findOne({ _id: String(request.params.assetId), campaign: campaign._id }) : null;
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }
  const errors = validateAsset(asset);
  if (errors.length > 0) {
    response.status(422).json({ success: false, error: { code: "ASSET_VALIDATION_FAILED", message: "Asset approval blocked", details: errors } });
    return;
  }
  asset.status = "APPROVED";
  asset.approvedAt = new Date();
  await asset.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({ userId: request.user!.id, userEmail: actor?.email || "unknown", action: "ASSET_APPROVED", campaignId: String(request.params.id), assetId: asset._id, metadata: { channelName: asset.channelName, assetType: asset.assetType } });
  response.json({ success: true, data: asset });
});

export const updateAsset = asyncController(async (request, response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  const asset = campaign ? await GeneratedAsset.findOne({ _id: String(request.params.assetId), campaign: campaign._id }) : null;
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }
  const content = request.body.content as Record<string, unknown> | undefined;
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Asset content is required" } });
    return;
  }
  asset.content = content;
  asset.status = "DRAFT";
  asset.approvedAt = undefined;
  asset.validationErrors = validateAsset(asset);
  asset.errorMessage = asset.validationErrors.length > 0 ? "Edited content failed validation" : undefined;
  await asset.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({ userId: request.user!.id, userEmail: actor?.email || "unknown", action: "ASSET_EDITED", campaignId: String(request.params.id), assetId: asset._id, metadata: { channelName: asset.channelName, assetType: asset.assetType } });
  response.json({ success: true, data: asset });
});

export const rejectAsset = asyncController(async (request, response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  const asset = campaign ? await GeneratedAsset.findOne({ _id: String(request.params.assetId), campaign: campaign._id }) : null;
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }
  asset.status = "REJECTED";
  asset.approvedAt = undefined;
  await asset.save();
  response.json({ success: true, data: asset });
});

export const launchCampaign = asyncController(async (request, response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({ success: false, error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to launch this campaign" } });
    return;
  }
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  if (isCampaignAlreadyLaunched(campaign.status)) {
    response.json({ success: true, data: { campaign, launchSummary: campaign.launchSummary, idempotent: true } });
    return;
  }
  const assets = await GeneratedAsset.find({ campaign: campaign._id });
  const launchBlockers = getLaunchBlockers(campaign.status, campaign.recommendations, assets);
  const validationErrors = assets.flatMap((asset) => asset.status === "APPROVED" ? validateAsset(asset) : []);
  if (validationErrors.length > 0) {
    response.status(422).json({ success: false, error: { code: "ASSET_VALIDATION_FAILED", message: "Mandatory asset validation failed", details: validationErrors } });
    return;
  }
  if (launchBlockers.length > 0) {
    response.status(400).json({ success: false, error: { code: "ASSETS_NOT_APPROVED", message: "Every required asset must be approved", details: launchBlockers } });
    return;
  }
  const selected = campaign.recommendations.filter((recommendation) => recommendation.selected);
  const launchedAt = new Date();
  const launchedChannels = selected.map((recommendation) => ({ channelName: recommendation.channelName, budget: recommendation.budget, estimatedRegistrations: recommendation.estimatedRegistrations }));
  const launchSummary = { campaignName: campaign.title, selectedChannels: launchedChannels.map((channel) => channel.channelName), totalAllocatedBudget: launchedChannels.reduce((total, channel) => total + channel.budget, 0), estimatedRegistrations: launchedChannels.reduce((total, channel) => total + channel.estimatedRegistrations, 0), approvedAssetCount: assets.filter((asset) => asset.status === "APPROVED").length, launchedAt };
  campaign.status = "LAUNCHED";
  campaign.launchedAt = launchedAt;
  campaign.set("launchedChannels", launchedChannels);
  campaign.launchSummary = launchSummary;
  await campaign.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({ userId: request.user!.id, userEmail: actor?.email || "unknown", action: "CAMPAIGN_LAUNCHED", campaignId: campaign._id, metadata: launchSummary });
  response.json({ success: true, data: { campaign, launchSummary } });
});

export const listActivity = asyncController(async (_request, response) => {
  response.json({ success: true, data: await AuditLog.find().sort({ timestamp: -1 }).limit(200).populate("campaignId", "title") });
});
