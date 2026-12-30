export interface ValidationError {
  assetId: string;
  fieldName: string;
  errorType:
    | "CHARACTER_LIMIT"
    | "PROHIBITED_CLAIM"
    | "MISSING_CONSENT"
    | "INVALID_CONSENT";
  errorMessage: string;
  currentLength?: number;
  maximumLength?: number;
}

const GUARANTEE_PATTERNS = [
  /\b(?:guaranteed?|guarantees?|assures?|assured)\b.{0,30}\b(?:admission|acceptance|enrollment)\b/i,
  /\b(?:admission|acceptance|enrollment)\b.{0,30}\b(?:guaranteed?|guarantees?|assured)\b/i,
  /\b(?:guaranteed?|guarantees?|assures?|assured)\b.{0,30}\b(?:job|employment|salary|career outcome|career outcomes|employment outcome)\b/i,
  /\b(?:job|employment|salary|career outcome|career outcomes|employment outcome)\b.{0,30}\b(?:guaranteed?|guarantees?|assured)\b/i,
  /\b(?:guaranteed?|guarantees?|assures?|assured)\b.{0,30}\b(?:educational outcome|learning outcome|degree outcome|graduate outcome)\b/i,
  /\b(?:educational outcome|learning outcome|degree outcome|graduate outcome)\b.{0,30}\b(?:guaranteed?|guarantees?|assured)\b/i,
] as const;

export function hasProhibitedClaim(value: string): boolean {
  const normalized = value
    .replace(/[“”"'`]/g, " ")
    .replace(/\b(?:isn't|aren't|won't|doesn't|don't|does not|do not|never)\s+(?:guarantee|guaranteed|guarantees|assure|assured|assurance)\b.{0,30}/gi, "")
    .replace(/\b(?:no|without)\s+(?:guarantee|guarantees|assurance)\s+(?:of\s+)?(?:admission|acceptance|enrollment|employment|salary|career outcomes?|educational outcomes?|learning outcomes?|degree outcomes?|graduate outcomes?)\b/gi, "");
  return GUARANTEE_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function validateAsset(
  asset: {
    _id: { toString(): string };
    channelName: string;
    assetType: string;
    content: Record<string, unknown>;
  },
): ValidationError[] {
  const errors: ValidationError[] = [];
  const assetId = asset._id.toString();
  const content = asset.content;

  const allTextFields = Object.entries(content)
    .filter(([, value]) => typeof value === "string")
    .map(([fieldName, value]) => ({ fieldName, value: value as string }));

  for (const { fieldName, value } of allTextFields) {
    if (hasProhibitedClaim(value)) {
      errors.push({
        assetId,
        fieldName,
        errorType: "PROHIBITED_CLAIM",
        errorMessage: "Content contains a prohibited guaranteed outcome claim.",
      });
    }
  }

  if (asset.channelName === "Google Search Ads" && asset.assetType === "ADVERTISEMENT_COPY") {
    const headline = typeof content.headline === "string" ? content.headline : "";
    const description = typeof content.description === "string" ? content.description : "";
    if (headline.length > 30) {
      errors.push({
        assetId,
        fieldName: "headline",
        errorType: "CHARACTER_LIMIT",
        errorMessage: "Google Ads headline must be 30 characters or fewer.",
        currentLength: headline.length,
        maximumLength: 30,
      });
    }
    if (description.length > 90) {
      errors.push({
        assetId,
        fieldName: "description",
        errorType: "CHARACTER_LIMIT",
        errorMessage: "Google Ads description must be 90 characters or fewer.",
        currentLength: description.length,
        maximumLength: 90,
      });
    }
  }

  if (asset.assetType === "REGISTRATION_FORM") {
    const consentKey = Object.keys(content).find((key) =>
      /email.*consent|consent.*email/i.test(key),
    );
    const consentValue = consentKey ? content[consentKey] : undefined;
    const consentWording = typeof content.consentLabel === "string"
      ? content.consentLabel
      : typeof content.consentWording === "string"
        ? content.consentWording
        : "";
    const consentType = content.emailConsentType;

    if (!consentKey || consentValue !== true || consentType !== "checkbox") {
      errors.push({
        assetId,
        fieldName: consentKey || "emailMarketingConsent",
        errorType: !consentKey ? "MISSING_CONSENT" : "INVALID_CONSENT",
        errorMessage: "A required email marketing consent checkbox must exist and be explicitly enabled.",
      });
    }
    if (consentWording.trim().length < 20) {
      errors.push({
        assetId,
        fieldName: "consentLabel",
        errorType: "INVALID_CONSENT",
        errorMessage: "Email marketing consent wording must clearly explain the consent.",
      });
    }
  }

  return errors;
}
