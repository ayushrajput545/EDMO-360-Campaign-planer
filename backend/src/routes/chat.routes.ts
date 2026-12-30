import { Router, type Request, type Response } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { createCampaignFromInstruction } from "../services/campaign-chat.service.js";

export const chatRoutes = Router();

chatRoutes.use(authenticate, authorize("MARKETING"));

chatRoutes.post("/campaigns", async (request: Request, response: Response) => {
  const message = request.body.message;
  if (typeof message !== "string" || message.trim().length < 10) {
    response.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Enter a campaign instruction." },
    });
    return;
  }

  const result = await createCampaignFromInstruction(message.trim(), request.user!.id);
  response.status(201).json({
    success: true,
    data: {
      message: "Campaign brief and channel recommendations were created.",
      campaign: result.campaign,
      brief: result.brief,
    },
  });
});
