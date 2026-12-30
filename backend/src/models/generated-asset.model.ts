import { Schema, model } from "mongoose";

const generatedAssetSchema = new Schema(
  {
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
    channelName: { type: String, required: true, index: true },
    assetType: {
      type: String,
      enum: ["ADVERTISEMENT_COPY", "LANDING_PAGE", "REGISTRATION_FORM"],
      required: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "APPROVED", "REJECTED"],
      default: "DRAFT",
      required: true,
    },
    content: { type: Schema.Types.Mixed, required: true },
    provider: { type: String, enum: ["template", "gemini"], required: true },
    errorMessage: { type: String },
    validationErrors: { type: Schema.Types.Mixed, default: [] },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);

generatedAssetSchema.index({ campaign: 1, channelName: 1, assetType: 1 }, { unique: true });

export const GeneratedAsset = model("GeneratedAsset", generatedAssetSchema);
