import { Schema, model, type InferSchemaType } from "mongoose";

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "LAUNCHING",
  "LAUNCHED",
  "LIVE",
  "COMPLETED",
] as const;

const recommendationSchema = new Schema(
  {
    channelName: { type: String, required: true },
    audience: { type: String, required: true },
    objective: { type: String, required: true },
    reason: { type: String, required: true },
    budget: { type: Number, required: true, min: 0 },
    costPerRegistration: { type: Number, required: true, min: 0.01 },
    estimatedRegistrations: { type: Number, required: true, min: 0 },
    selected: { type: Boolean, required: true, default: true },
  },
  { _id: false },
);

const campaignSchema = new Schema(
  {
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventType: { type: String, required: true, trim: true },
    program: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    eventDate: { type: Date, required: true },
    eventTime: { type: String, required: true },
    audience: { type: String, required: true, trim: true },
    registrationGoal: { type: Number, required: true, min: 0 },
    totalBudget: { type: Number, required: true, min: 0 },
    status: { type: String, enum: CAMPAIGN_STATUSES, default: "DRAFT" },
    recommendations: { type: [recommendationSchema], default: [] },
    approvedAt: { type: Date },
    launchedAt: { type: Date },
    launchedChannels: {
      type: [
        {
          channelName: { type: String, required: true },
          budget: { type: Number, required: true, min: 0 },
          estimatedRegistrations: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    launchSummary: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

export type CampaignDocument = InferSchemaType<typeof campaignSchema>;
export const Campaign = model("Campaign", campaignSchema);
