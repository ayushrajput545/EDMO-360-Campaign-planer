import express, { type Express } from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

let app: Express;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters";
  const { chatRoutes } = await import("../src/routes/chat.routes.js");
  app = express();
  app.use(express.json());
  app.use("/api/chat", chatRoutes);
});

describe("campaign chat authorization", () => {
  it("rejects unauthenticated chat requests", async () => {
    await request(app)
      .post("/api/chat/campaigns")
      .send({ message: "Plan a webinar for the Online MBA." })
      .expect(401);
  });

  it("rejects admissions users", async () => {
    const token = jwt.sign(
      { sub: "507f1f77bcf86cd799439013", role: "ADMISSIONS" },
      process.env.JWT_SECRET as string,
    );
    await request(app)
      .post("/api/chat/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Plan a webinar for the Online MBA." })
      .expect(403);
  });
});
