import { Schema, model } from "mongoose";

export const AUDIT_ACTIONS = [
  "CAMPAIGN_PLAN_APPROVED",
  "ASSET_APPROVED",
  "ASSET_EDITED",
  "ASSET_REGENERATED",
  "CAMPAIGN_LAUNCHED",
] as const;

const auditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    userEmail: { type: String, required: true, index: true },
    action: { type: String, enum: AUDIT_ACTIONS, required: true, index: true },
    campaignId: { type: Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    assetId: { type: Schema.Types.ObjectId, ref: "GeneratedAsset" },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: "timestamp", updatedAt: false } },
);

export const AuditLog = model("AuditLog", auditLogSchema);
