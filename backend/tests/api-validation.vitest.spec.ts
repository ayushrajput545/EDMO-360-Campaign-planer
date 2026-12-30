import express, { type Express } from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const campaignFindOne = vi.fn();
const generatedAssetFindOne = vi.fn();

vi.mock("../src/models/campaign.model.js", () => ({
  Campaign: { findOne: campaignFindOne },
}));

vi.mock("../src/models/generated-asset.model.js", () => ({
  GeneratedAsset: { findOne: generatedAssetFindOne },
}));

let app: Express;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
  const { campaignRoutes } = await import("../src/routes/campaign.routes.js");
  app = express();
  app.use(express.json());
  app.use("/api/campaigns", campaignRoutes);
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("asset approval API", () => {
  it("requires explicit confirmation before asset approval", async () => {
    const campaignId = "507f1f77bcf86cd799439011";
    const assetId = "507f1f77bcf86cd799439012";
    const token = jwt.sign(
      { sub: "507f1f77bcf86cd799439013", role: "MARKETING" },
      process.env.JWT_SECRET as string,
    );

    await request(app)
      .post(`/api/campaigns/${campaignId}/assets/${assetId}/approve`)
      .set("Authorization", `Bearer ${token}`)
      .send({})
      .expect(400);
  });

  it("rejects invalid content through a direct API request", async () => {
    const campaignId = "507f1f77bcf86cd799439011";
    const assetId = "507f1f77bcf86cd799439012";
    campaignFindOne.mockResolvedValue({ _id: campaignId });
    generatedAssetFindOne.mockResolvedValue({
      _id: { toString: () => assetId },
      channelName: "Google Search Ads",
      assetType: "ADVERTISEMENT_COPY",
      content: {
        headline: "A".repeat(31),
        primaryText: "Join now",
        description: "A".repeat(91),
        callToAction: "Register",
      },
      save: vi.fn(),
    });
    const token = jwt.sign(
      { sub: "507f1f77bcf86cd799439013", role: "MARKETING" },
      process.env.JWT_SECRET as string,
    );

    const response = await request(app)
      .post(`/api/campaigns/${campaignId}/assets/${assetId}/approve`)
      .set("Authorization", `Bearer ${token}`)
      .send({ confirmed: true })
      .expect(422);

    expect(response.body.error.code).toBe("ASSET_VALIDATION_FAILED");
    expect(response.body.error.details).toHaveLength(2);
  });
});
