import { describe, expect, it } from "vitest";
import { validateAsset } from "../src/services/content-validation.service.js";

const channels = [
  "Google Search Ads",
  "Meta Ads",
  "LinkedIn Ads",
  "Retargeting Ads",
  "Organic Social Media",
  "Email Marketing",
] as const;

function asset(channelName: string, content: Record<string, unknown>, assetType = "ADVERTISEMENT_COPY") {
  return {
    _id: { toString: () => "asset-1" },
    channelName,
    assetType,
    content,
  };
}

describe("centralized content validation", () => {
  it.each(channels)("rejects guaranteed admission across %s", (channelName) => {
    const errors = validateAsset(asset(channelName, {
      headline: "Get guaranteed admission",
      primaryText: "Join now",
      description: "Explore the program",
      callToAction: "Apply",
    }));
    expect(errors.some((error) => error.errorType === "PROHIBITED_CLAIM")).toBe(true);
  });

  it.each(channels)("rejects guaranteed employment across %s", (channelName) => {
    const errors = validateAsset(asset(channelName, {
      headline: "Guaranteed employment",
      primaryText: "Complete the program",
      description: "Learn more",
      callToAction: "Register",
    }));
    expect(errors.some((error) => error.errorType === "PROHIBITED_CLAIM")).toBe(true);
  });

  it("accepts safe content", () => {
    const errors = validateAsset(asset("Meta Ads", {
      headline: "Explore our Online MBA",
      primaryText: "Discover new learning opportunities",
      description: "Join our upcoming webinar",
      callToAction: "Learn more",
    }));
    expect(errors).toEqual([]);
  });

  it("handles negated guarantee statements appropriately", () => {
    const errors = validateAsset(asset("LinkedIn Ads", {
      headline: "We cannot guarantee admission",
      primaryText: "Explore options",
      description: "Learn more",
      callToAction: "Register",
    }));
    expect(errors.some((error) => error.errorType === "PROHIBITED_CLAIM")).toBe(false);
  });

  it("enforces Google headline and description limits", () => {
    const errors = validateAsset(asset("Google Search Ads", {
      headline: "A".repeat(31),
      primaryText: "Join now",
      description: "B".repeat(91),
      callToAction: "Register",
    }));
    expect(errors.filter((error) => error.errorType === "CHARACTER_LIMIT")).toHaveLength(2);
  });

  it.each(["Google Search Ads", "Meta Ads", "LinkedIn Ads", "Retargeting Ads", "Organic Social Media", "Email Marketing"])(
    "applies channel-specific ad text limits to %s",
    (channelName) => {
      const errors = validateAsset(asset(channelName, {
        headline: "A".repeat(61),
        primaryText: "Join now",
        description: "B".repeat(181),
        callToAction: "C".repeat(31),
      }));
      const limits = errors.filter((error) => error.errorType === "CHARACTER_LIMIT");
      if (channelName === "Google Search Ads") {
        expect(limits.some((error) => error.fieldName === "headline")).toBe(true);
        expect(limits.some((error) => error.fieldName === "description")).toBe(true);
      } else {
        expect(limits.some((error) => error.fieldName === "headline")).toBe(true);
        expect(limits.some((error) => error.fieldName === "description")).toBe(true);
      }
    },
  );

  it("enforces landing page and registration form character limits", () => {
    const landingErrors = validateAsset(asset("Meta Ads", {
      heroHeading: "A".repeat(81),
      subheading: "Join now",
      eventDescription: "Learn more",
      programDetails: "Program",
      eventDateAndTime: "Date",
      benefitsOfAttending: ["Benefit"],
      callToAction: "Register",
    }, "LANDING_PAGE"));
    const formErrors = validateAsset(asset("Email Marketing", {
      formTitle: "A".repeat(81),
      formDescription: "Register",
      fullNameField: "Full name",
      emailField: "Email",
      phoneField: "Phone",
      programInterestField: "Program",
      consentLabel: "I consent to receive email communications about this event.",
      emailConsentType: "checkbox",
      mandatoryEmailMarketingConsent: true,
    }, "REGISTRATION_FORM"));

    expect(landingErrors.some((error) => error.fieldName === "heroHeading")).toBe(true);
    expect(formErrors.some((error) => error.fieldName === "formTitle")).toBe(true);
  });

  it.each(["Meta Ads", "LinkedIn Ads", "Email Marketing"])(
    "does not apply Google limits to %s",
    (channelName) => {
      const errors = validateAsset(asset(channelName, {
        headline: "A".repeat(31),
        primaryText: "Join now",
        description: "B".repeat(91),
        callToAction: "Register",
      }));
      expect(errors.some((error) => error.errorType === "CHARACTER_LIMIT")).toBe(false);
    },
  );

  it("rejects registration forms without email consent", () => {
    const errors = validateAsset(asset("Email Marketing", {
      formTitle: "Register",
      formDescription: "Register for the event",
      fullNameField: "Full name",
      emailField: "Email",
      phoneField: "Phone",
      programInterestField: "Program",
      consentLabel: "I consent to receive email communications.",
      emailConsentType: "checkbox",
      mandatoryEmailMarketingConsent: false,
    }, "REGISTRATION_FORM"));
    expect(errors.some((error) => error.errorType === "INVALID_CONSENT")).toBe(true);
  });
});
