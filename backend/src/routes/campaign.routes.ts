import { Router, type Request, type Response } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { Campaign } from "../models/campaign.model.js";
import { calculateRecommendations, generateRecommendations } from "../services/recommendation.service.js";
import { GeneratedAsset } from "../models/generated-asset.model.js";
import {
  generateCampaignAssets,
  regenerateCampaignAsset,
} from "../services/content-generation.service.js";
import { validateAsset } from "../services/content-validation.service.js";
import { createAuditLog } from "../services/audit-log.service.js";
import { AuditLog } from "../models/audit-log.model.js";
import { User } from "../models/user.model.js";
import { getLaunchBlockers, isCampaignAlreadyLaunched } from "../services/campaign-launch.service.js";

export const campaignRoutes = Router();

campaignRoutes.use(authenticate, authorize("MARKETING"));

campaignRoutes.post("/", async (request: Request, response: Response) => {
  const body = request.body as Record<string, unknown>;
  const requiredStrings = ["eventType", "program", "title", "eventTime", "audience"];
  const missingString = requiredStrings.some(
    (key) => typeof body[key] !== "string" || (body[key] as string).trim() === "",
  );
  const eventDate = typeof body.eventDate === "string" ? new Date(body.eventDate) : null;
  const registrationGoal = body.registrationGoal;
  const totalBudget = body.totalBudget;

  if (
    missingString ||
    !eventDate ||
    Number.isNaN(eventDate.getTime()) ||
    typeof registrationGoal !== "number" ||
    registrationGoal < 0 ||
    typeof totalBudget !== "number" ||
    totalBudget < 0
  ) {
    response.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid campaign details" },
    });
    return;
  }

  const campaign = await Campaign.create({
    ...body,
    eventDate,
    createdBy: request.user?.id,
  });
  response.status(201).json({ success: true, data: campaign });
});

campaignRoutes.get("/", async (_request: Request, response: Response) => {
  const campaigns = await Campaign.find().sort({ createdAt: -1 });
  response.json({ success: true, data: campaigns });
});

campaignRoutes.get("/:id/recommendations", async (request: Request, response: Response) => {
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
  response.json({
    success: true,
    data: {
      campaign,
      recommendations: campaign.recommendations,
      summary: {
        ...summary,
        remainingBudget: campaign.totalBudget - summary.selectedBudget,
        registrationGoal: campaign.registrationGoal,
      },
    },
  });
});

campaignRoutes.post("/:id/recommendations", async (request: Request, response: Response) => {
  const campaign = await Campaign.findOne({ _id: request.params.id, createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }

  const recommendations = request.body.recommendations as Array<{
    channelName?: string;
    budget?: number;
    selected?: boolean;
  }> | undefined;

  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Recommendations are required" } });
    return;
  }

  const persisted = campaign.recommendations;
  const updated = recommendations.map((item) => {
    const existing = persisted.find((recommendation) => recommendation.channelName === item.channelName);
    if (!existing) throw new Error("Unknown recommendation channel");
    if (typeof item.budget !== "number" || item.budget < 0 || typeof item.selected !== "boolean") {
      throw new Error("Invalid recommendation selection or budget");
    }
    return {
      ...existing.toObject(),
      budget: item.budget,
      estimatedRegistrations: Math.round(item.budget / existing.costPerRegistration),
      selected: item.selected,
    };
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

campaignRoutes.post("/:id/approve", async (request: Request, response: Response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({
      success: false,
      error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to approve the campaign plan" },
    });
    return;
  }
  const campaign = await Campaign.findOne({ _id: request.params.id, createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }

  const summary = calculateRecommendations(campaign.recommendations);
  if (summary.selectedCount === 0) {
    response.status(400).json({ success: false, error: { code: "NO_RECOMMENDATIONS", message: "Select at least one recommendation" } });
    return;
  }
  if (summary.selectedBudget > campaign.totalBudget) {
    response.status(400).json({ success: false, error: { code: "BUDGET_EXCEEDED", message: "Selected budget exceeds campaign budget" } });
    return;
  }

  campaign.status = "APPROVED";
  campaign.approvedAt = new Date();
  await campaign.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({
    userId: request.user!.id,
    userEmail: actor?.email || "unknown",
    action: "CAMPAIGN_PLAN_APPROVED",
    campaignId: campaign._id,
    metadata: { campaignTitle: campaign.title },
  });
  response.json({ success: true, data: campaign });
});

campaignRoutes.post("/:id/assets/generate", async (request: Request, response: Response) => {
  const assets = await generateCampaignAssets(String(request.params.id), request.user!.id);
  response.status(201).json({ success: true, data: assets });
});

campaignRoutes.get("/:id/assets", async (request: Request, response: Response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  const assets = await GeneratedAsset.find({ campaign: campaign._id }).sort({ channelName: 1, assetType: 1 });
  response.json({ success: true, data: assets });
});

campaignRoutes.post("/:id/assets/:assetId/regenerate", async (request: Request, response: Response) => {
  const asset = await regenerateCampaignAsset(
    String(request.params.id),
    request.user!.id,
    String(request.params.assetId),
  );
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({
    userId: request.user!.id,
    userEmail: actor?.email || "unknown",
    action: "ASSET_REGENERATED",
    campaignId: String(request.params.id),
    assetId: String(request.params.assetId),
    metadata: { channelName: asset && typeof asset === "object" && "channelName" in asset ? asset.channelName : undefined },
  });
  response.json({ success: true, data: asset });
});

campaignRoutes.post("/:id/assets/:assetId/approve", async (request: Request, response: Response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({
      success: false,
      error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to approve this asset" },
    });
    return;
  }
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }

  const asset = await GeneratedAsset.findOne({
    _id: String(request.params.assetId),
    campaign: campaign._id,
  });
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }

  const errors = validateAsset(asset);
  if (errors.length > 0) {
    response.status(422).json({
      success: false,
      error: { code: "ASSET_VALIDATION_FAILED", message: "Asset approval blocked", details: errors },
    });
    return;
  }

  asset.status = "APPROVED";
  asset.approvedAt = new Date();
  await asset.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({
    userId: request.user!.id,
    userEmail: actor?.email || "unknown",
    action: "ASSET_APPROVED",
    campaignId: campaign._id,
    assetId: asset._id,
    metadata: { channelName: asset.channelName, assetType: asset.assetType },
  });
  response.json({ success: true, data: asset });
});

campaignRoutes.put("/:id/assets/:assetId", async (request: Request, response: Response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  const asset = await GeneratedAsset.findOne({
    _id: String(request.params.assetId),
    campaign: campaign._id,
  });
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }
  const content = request.body.content as Record<string, unknown> | undefined;
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    response.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Asset content is required" },
    });
    return;
  }

  asset.content = content;
  asset.status = "DRAFT";
  asset.approvedAt = undefined;
  asset.validationErrors = validateAsset(asset);
  asset.errorMessage = asset.validationErrors.length > 0 ? "Edited content failed validation" : undefined;
  await asset.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({
    userId: request.user!.id,
    userEmail: actor?.email || "unknown",
    action: "ASSET_EDITED",
    campaignId: campaign._id,
    assetId: asset._id,
    metadata: { channelName: asset.channelName, assetType: asset.assetType },
  });
  response.json({ success: true, data: asset });
});

campaignRoutes.post("/:id/assets/:assetId/reject", async (request: Request, response: Response) => {
  const campaign = await Campaign.findOne({ _id: String(request.params.id), createdBy: request.user?.id });
  if (!campaign) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Campaign not found" } });
    return;
  }
  const asset = await GeneratedAsset.findOne({
    _id: String(request.params.assetId),
    campaign: campaign._id,
  });
  if (!asset) {
    response.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Asset not found" } });
    return;
  }

  asset.status = "REJECTED";
  asset.approvedAt = undefined;
  await asset.save();
  response.json({ success: true, data: asset });
});

campaignRoutes.post("/:id/launch", async (request: Request, response: Response) => {
  if (request.body.confirmed !== true) {
    response.status(400).json({
      success: false,
      error: { code: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required to launch this campaign" },
    });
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

  if (campaign.status !== "APPROVED") {
    response.status(400).json({
      success: false,
      error: { code: "PLAN_NOT_APPROVED", message: "Campaign plan must be approved before launch" },
    });
    return;
  }

  const assets = await GeneratedAsset.find({ campaign: campaign._id });
  const launchBlockers = getLaunchBlockers(campaign.status, campaign.recommendations, assets);
  const validationErrors = assets.flatMap((asset) =>
    asset.status === "APPROVED" ? validateAsset(asset) : [],
  );
  if (validationErrors.length > 0) {
    response.status(422).json({
      success: false,
      error: { code: "ASSET_VALIDATION_FAILED", message: "Mandatory asset validation failed", details: validationErrors },
    });
    return;
  }

  const selectedChannels = campaign.recommendations
    .filter((recommendation) => recommendation.selected)
    .map((recommendation) => recommendation.channelName);
  if (launchBlockers.length > 0) {
    response.status(400).json({
      success: false,
      error: { code: "ASSETS_NOT_APPROVED", message: "Every required asset must be approved", details: launchBlockers },
    });
    return;
  }

  const selectedRecommendations = campaign.recommendations.filter((recommendation) => recommendation.selected);
  const estimatedRegistrations = selectedRecommendations.reduce(
    (total, recommendation) => total + recommendation.estimatedRegistrations,
    0,
  );
  const launchedChannels = selectedRecommendations.map((recommendation) => ({
    channelName: recommendation.channelName,
    budget: recommendation.budget,
    estimatedRegistrations: recommendation.estimatedRegistrations,
  }));
  const launchedAt = new Date();
  const launchSummary = {
    campaignName: campaign.title,
    selectedChannels: launchedChannels.map((channel) => channel.channelName),
    totalAllocatedBudget: launchedChannels.reduce((total, channel) => total + channel.budget, 0),
    estimatedRegistrations,
    approvedAssetCount: assets.filter((asset) => asset.status === "APPROVED").length,
    launchedAt,
  };

  campaign.status = "LAUNCHED";
  campaign.launchedAt = launchedAt;
  campaign.set("launchedChannels", launchedChannels);
  campaign.launchSummary = launchSummary;
  await campaign.save();
  const actor = await User.findById(request.user?.id).select("email");
  await createAuditLog({
    userId: request.user!.id,
    userEmail: actor?.email || "unknown",
    action: "CAMPAIGN_LAUNCHED",
    campaignId: campaign._id,
    metadata: launchSummary,
  });
  response.json({ success: true, data: { campaign, launchSummary } });
});

campaignRoutes.get("/activity", async (_request: Request, response: Response) => {
  const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(200).populate("campaignId", "title");
  response.json({ success: true, data: logs });
});
