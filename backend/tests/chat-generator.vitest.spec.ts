import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

import { GeminiChatGenerator } from "../src/services/gemini-chat.service.js";

describe("Gemini campaign chat generator", () => {
  beforeEach(() => {
    generateContent.mockReset();
  });

  it("extracts campaign details from natural-language instructions", async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({
        eventType: "Webinar",
        program: "Online MBA",
        title: "Online MBA Webinar",
        eventDate: "2027-01-14",
        eventTime: "18:00",
        targetAudience: "Prospective graduate students",
        registrationGoal: 250,
        totalBudget: 4000,
      }),
    });
    const generator = new GeminiChatGenerator("test-key", "test-model");

    const result = await generator.extract(
      "Plan a webinar for the Online MBA on January 14 with a $4,000 budget.",
    );

    expect(result).toMatchObject({
      eventType: "Webinar",
      program: "Online MBA",
      eventDate: "2027-01-14",
      registrationGoal: 250,
      totalBudget: 4000,
    });
  });
});
