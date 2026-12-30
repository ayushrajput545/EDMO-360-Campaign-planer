import mongoose, { type Types } from "mongoose";
import { AuditLog } from "../models/audit-log.model.js";
import type { AUDIT_ACTIONS } from "../models/audit-log.model.js";

type AuditAction = (typeof AUDIT_ACTIONS)[number];

export function createAuditLog(input: {
  userId: Types.ObjectId | string;
  userEmail: string;
  action: AuditAction;
  campaignId: Types.ObjectId | string;
  assetId?: Types.ObjectId | string;
  metadata?: Record<string, unknown>;
}): Promise<unknown> {
  const audit = new AuditLog({
    ...input,
    userId: new mongoose.Types.ObjectId(input.userId.toString()),
    campaignId: new mongoose.Types.ObjectId(input.campaignId.toString()),
    assetId: input.assetId ? new mongoose.Types.ObjectId(input.assetId.toString()) : undefined,
  });
  return audit.save();
}
