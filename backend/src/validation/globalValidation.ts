export interface ValidationError {
  assetId: string;
  fieldName: string;
  errorType: "CHARACTER_LIMIT" | "PROHIBITED_CLAIM" | "REQUIRED_FIELD" | "MISSING_CONSENT" | "INVALID_CONSENT";
  errorMessage: string;
  currentLength?: number;
  maximumLength?: number;
}

export interface ValidationAsset {
  _id: { toString(): string };
  channelName: string;
  assetType: string;
  content: Record<string, unknown>;
}

const GUARANTEE_SUBJECTS =
  "(?:admission|acceptance|enrollment|job|jobs|employment|job placement|salary|career outcomes?|academic outcomes?|educational outcomes?|learning outcomes?)";

const GUARANTEE_PATTERNS = [
  new RegExp(`\\b(?:guaranteed?|guarantees?|assures?|assured)\\b.{0,35}\\b${GUARANTEE_SUBJECTS}\\b`, "i"),
  new RegExp(`\\b${GUARANTEE_SUBJECTS}\\b.{0,35}\\b(?:guaranteed?|guarantees?|assures?|assured)\\b`, "i"),
] as const;

const RANKING_PATTERNS = [
  /\b(?:guaranteed?|guarantees?|assures?|assured)\b.{0,35}\b(?:accreditation|certification|ranking)\b/i,
  /\b(?:our|the)\s+(?:university|institution|program)\s+(?:is|has been)\s+(?:number|ranked|accredited|certified)\b.{0,20}\b(?:#?\d|accredited|certified)\b/i,
  /\b(?:top|highest)\s+(?:ranked|ranked?)\s+(?:university|institution|program)\b/i,
  /\b(?:we are|our university is|our institution is|our program is)\s+(?:#1|number 1|top-ranked|accredited|certified)\b/i,
  /\b(?:ranked|accredited|certified)\s+(?:by|as)\s+(?:the\s+)?(?:#1|number 1|top)\b/i,
] as const;

function stripNegatedClaims(value: string): string {
  return value
    .replace(/\b(?:we\s+)?(?:cannot|can't|couldn't|do not|don't|does not|doesn't|never|not)\s+(?:guarantee|assure|promise)\b.{0,45}/gi, "")
    .replace(/\b(?:no|without)\s+(?:guarantee|assurance)\s+(?:of\s+)?[^.;,!?]{0,35}/gi, "");
}

export function hasProhibitedClaim(value: string): boolean {
  const normalized = stripNegatedClaims(value.replace(/[“”"'`]/g, " "));
  return [...GUARANTEE_PATTERNS, ...RANKING_PATTERNS].some((pattern) => pattern.test(normalized));
}

export function validateGlobalFields(asset: ValidationAsset): ValidationError[] {
  const assetId = asset._id.toString();
  const errors: ValidationError[] = [];

  for (const [fieldName, rawValue] of Object.entries(asset.content)) {
    if (typeof rawValue !== "string") continue;
    if (rawValue.trim().length === 0) {
      errors.push({
        assetId,
        fieldName,
        errorType: "REQUIRED_FIELD",
        errorMessage: `${fieldName} cannot be empty.`,
      });
      continue;
    }
    if (hasProhibitedClaim(rawValue)) {
      errors.push({
        assetId,
        fieldName,
        errorType: "PROHIBITED_CLAIM",
        errorMessage: "Content contains a misleading or prohibited outcome claim.",
      });
    }
  }

  if (asset.assetType === "ADVERTISEMENT_COPY") {
    for (const fieldName of ["headline", "primaryText", "description", "callToAction"]) {
      const value = asset.content[fieldName];
      if (typeof value !== "string" || value.trim() === "") {
        errors.push({
          assetId,
          fieldName,
          errorType: "REQUIRED_FIELD",
          errorMessage: `${fieldName} is required.`,
        });
      }
    }
  }

  const requiredFields =
    asset.assetType === "LANDING_PAGE"
      ? ["heroHeading", "subheading", "eventDescription", "programDetails", "eventDateAndTime", "callToAction"]
      : asset.assetType === "REGISTRATION_FORM"
        ? ["formTitle", "formDescription", "fullNameField", "emailField", "phoneField", "programInterestField", "consentLabel"]
        : [];

  for (const fieldName of requiredFields) {
    const value = asset.content[fieldName];
    if (typeof value !== "string" || value.trim() === "") {
      errors.push({
        assetId,
        fieldName,
        errorType: "REQUIRED_FIELD",
        errorMessage: `${fieldName} is required.`,
      });
    }
  }

  if (asset.assetType === "LANDING_PAGE") {
    const benefits = asset.content.benefitsOfAttending;
    if (!Array.isArray(benefits) || benefits.length === 0 || benefits.some((benefit) => typeof benefit !== "string" || benefit.trim() === "")) {
      errors.push({
        assetId,
        fieldName: "benefitsOfAttending",
        errorType: "REQUIRED_FIELD",
        errorMessage: "At least one non-empty benefit is required.",
      });
    }
  }

  return errors;
}
