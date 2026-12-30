import type { ValidationAsset, ValidationError } from "./globalValidation.js";

export function validateGoogleAds(asset: ValidationAsset): ValidationError[] {
  if (asset.channelName !== "Google Search Ads" || asset.assetType !== "ADVERTISEMENT_COPY") return [];
  const assetId = asset._id.toString();
  const errors: ValidationError[] = [];
  const checks = [
    { fieldName: "headline", maximumLength: 30 },
    { fieldName: "description", maximumLength: 90 },
  ] as const;

  for (const { fieldName, maximumLength } of checks) {
    const value = typeof asset.content[fieldName] === "string" ? asset.content[fieldName] as string : "";
    if (value.length > maximumLength) {
      errors.push({
        assetId,
        fieldName,
        errorType: "CHARACTER_LIMIT",
        errorMessage: `Google Search Ads ${fieldName} must be ${maximumLength} characters or fewer.`,
        currentLength: value.length,
        maximumLength,
      });
    }
  }
  return errors;
}
