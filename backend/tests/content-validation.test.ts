import assert from "node:assert/strict";
import test from "node:test";
import { hasProhibitedClaim, validateAsset } from "../src/services/content-validation.service.js";

test("detects guaranteed admission and employment sentence structures", () => {
  assert.equal(hasProhibitedClaim("Get guaranteed admission into our MBA program."), true);
  assert.equal(hasProhibitedClaim("Complete your MBA and get a guaranteed job."), true);
  assert.equal(hasProhibitedClaim("We guarantee employment after graduation."), true);
  assert.equal(hasProhibitedClaim("Guaranteed career outcomes are available."), true);
});

test("allows contextual, non-guaranteed career language", () => {
  assert.equal(hasProhibitedClaim("Explore our Online MBA program."), false);
  assert.equal(hasProhibitedClaim("Discover new career development opportunities."), false);
  assert.equal(hasProhibitedClaim("There is no guarantee of admission."), false);
  assert.equal(hasProhibitedClaim("We do not guarantee employment."), false);
});

test("rejects Google Ads fields over character limits", () => {
  const errors = validateAsset({
    _id: { toString: () => "asset-1" },
    channelName: "Google Search Ads",
    assetType: "ADVERTISEMENT_COPY",
    content: {
      headline: "A".repeat(31),
      description: "A".repeat(91),
    },
  });

  const characterErrors = errors.filter((error) => error.errorType === "CHARACTER_LIMIT");
  assert.equal(characterErrors.length, 2);
  assert.equal(characterErrors[0]?.maximumLength, 30);
  assert.equal(characterErrors[1]?.maximumLength, 90);
});

test("rejects registration forms without valid email consent", () => {
  const errors = validateAsset({
    _id: { toString: () => "asset-2" },
    channelName: "Email Marketing",
    assetType: "REGISTRATION_FORM",
    content: {
      formTitle: "Register",
      emailConsentField: "emailMarketingConsent",
      emailConsentType: "checkbox",
      consentLabel: "Short",
      mandatoryEmailMarketingConsent: false,
    },
  });

  assert.equal(errors.some((error) => error.errorType === "INVALID_CONSENT"), true);
});
