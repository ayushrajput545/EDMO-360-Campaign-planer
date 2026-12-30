import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { createChatCampaign } from "../controllers/chat.controller.js";

export const chatRoutes = Router();

chatRoutes.use(authenticate, authorize("MARKETING"));
chatRoutes.post("/campaigns", createChatCampaign);
