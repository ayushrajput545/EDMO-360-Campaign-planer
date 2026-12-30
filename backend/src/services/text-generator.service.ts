import { GeminiGenerator } from "./gemini-generator.service.js";
import { TemplateGenerator } from "./template-generator.service.js";
import type { TextGenerator } from "../types/content-generation.js";

let geminiWarningShown = false;

export function getTextGenerator(): TextGenerator {
  const provider = (process.env.TEXT_GENERATION_PROVIDER || "template").toLowerCase();
  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      return new GeminiGenerator(apiKey, process.env.GEMINI_MODEL || "gemini-2.0-flash");
    }
    if (!geminiWarningShown) {
      console.warn("GEMINI_API_KEY is missing; using template generation.");
      geminiWarningShown = true;
    }
  }
  return new TemplateGenerator();
}
