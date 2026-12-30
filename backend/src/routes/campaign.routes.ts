import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import {
  approveAsset,
  approveCampaignPlan,
  createCampaign,
  generateAssets,
  getRecommendations,
  launchCampaign,
  listActivity,
  listAssets,
  listCampaigns,
  regenerateAsset,
  rejectAsset,
  saveRecommendations,
  updateAsset,
} from "../controllers/campaign.controller.js";

export const campaignRoutes = Router();

campaignRoutes.use(authenticate, authorize("MARKETING"));

campaignRoutes.post("/", createCampaign);
campaignRoutes.get("/", listCampaigns);
campaignRoutes.get("/:id/recommendations", getRecommendations);
campaignRoutes.post("/:id/recommendations", saveRecommendations);
campaignRoutes.post("/:id/approve", approveCampaignPlan);
campaignRoutes.post("/:id/assets/generate", generateAssets);
campaignRoutes.get("/:id/assets", listAssets);
campaignRoutes.post("/:id/assets/:assetId/regenerate", regenerateAsset);
campaignRoutes.post("/:id/assets/:assetId/approve", approveAsset);
campaignRoutes.put("/:id/assets/:assetId", updateAsset);
campaignRoutes.post("/:id/assets/:assetId/reject", rejectAsset);
campaignRoutes.post("/:id/launch", launchCampaign);
campaignRoutes.get("/activity", listActivity);
