import type { ValidationAsset, ValidationError } from "./globalValidation.js";

export function validateRegistrationForm(asset: ValidationAsset): ValidationError[] {
  if (asset.assetType !== "REGISTRATION_FORM") return [];
  const assetId = asset._id.toString();
  const errors: ValidationError[] = [];
  const fullName = asset.content.fullNameField;
  const email = asset.content.emailField;
  const consentKey = Object.keys(asset.content).find((key) => /email.*consent|consent.*email/i.test(key));
  const consentValue = consentKey ? asset.content[consentKey] : undefined;
  const consentType = asset.content.emailConsentType;
  const consentWording = typeof asset.content.consentLabel === "string"
    ? asset.content.consentLabel
    : typeof asset.content.consentWording === "string"
      ? asset.content.consentWording
      : "";

  if (typeof fullName !== "string" || fullName.trim() === "") {
    errors.push({ assetId, fieldName: "fullNameField", errorType: "REQUIRED_FIELD", errorMessage: "Full name field is required." });
  }
  if (typeof email !== "string" || email.trim() === "") {
    errors.push({ assetId, fieldName: "emailField", errorType: "REQUIRED_FIELD", errorMessage: "Email address field is required." });
  }
  if (!consentKey || consentValue !== true || consentType !== "checkbox") {
    errors.push({
      assetId,
      fieldName: consentKey || "emailMarketingConsent",
      errorType: consentKey ? "INVALID_CONSENT" : "MISSING_CONSENT",
      errorMessage: "Email marketing consent must be an enabled checkbox.",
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
  return errors;
}
