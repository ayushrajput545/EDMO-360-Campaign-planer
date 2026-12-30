import type { ValidationAsset, ValidationError } from "./globalValidation.js";

const ADVERTISEMENT_LIMITS: Record<string, number> = {
  headline: 60,
  primaryText: 500,
  description: 180,
  callToAction: 30,
};

const GOOGLE_ADVERTISEMENT_LIMITS: Record<string, number> = {
  headline: 30,
  primaryText: 500,
  description: 90,
  callToAction: 30,
};

const LANDING_PAGE_LIMITS: Record<string, number> = {
  heroHeading: 80,
  subheading: 160,
  eventDescription: 1000,
  programDetails: 300,
  eventDateAndTime: 100,
  callToAction: 30,
};

const REGISTRATION_FORM_LIMITS: Record<string, number> = {
  formTitle: 80,
  formDescription: 500,
  fullNameField: 80,
  emailField: 80,
  phoneField: 30,
  programInterestField: 120,
  consentLabel: 300,
};

export function validateChannelCharacterLimits(asset: ValidationAsset): ValidationError[] {
  const assetId = asset._id.toString();
  const limits =
    asset.assetType === "ADVERTISEMENT_COPY"
      ? asset.channelName === "Google Search Ads"
        ? GOOGLE_ADVERTISEMENT_LIMITS
        : ADVERTISEMENT_LIMITS
      : asset.assetType === "LANDING_PAGE"
        ? LANDING_PAGE_LIMITS
        : asset.assetType === "REGISTRATION_FORM"
          ? REGISTRATION_FORM_LIMITS
          : {};

  const errors: ValidationError[] = [];
  for (const [fieldName, maximumLength] of Object.entries(limits)) {
    const value = asset.content[fieldName];
    if (typeof value !== "string") continue;
    if (value.length > maximumLength) {
      errors.push({
        assetId,
        fieldName,
        errorType: "CHARACTER_LIMIT",
        errorMessage: `${fieldName} must be ${maximumLength} characters or fewer.`,
        currentLength: value.length,
        maximumLength,
      });
    }
  }

  if (asset.assetType === "LANDING_PAGE") {
    const benefits = asset.content.benefitsOfAttending;
    if (Array.isArray(benefits)) {
      benefits.forEach((benefit, index) => {
        if (typeof benefit !== "string") return;
        if (benefit.length > 300) {
          errors.push({
            assetId,
            fieldName: `benefitsOfAttending[${index}]`,
            errorType: "CHARACTER_LIMIT",
            errorMessage: "Each benefit must be 300 characters or fewer.",
            currentLength: benefit.length,
            maximumLength: 300,
          });
        }
      });
    }
  }

  return errors;
}
