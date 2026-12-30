export interface FrontendValidationError {
  fieldName: string;
  message: string;
  currentLength?: number;
  maximumLength?: number;
}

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

const OTHER_LIMITS: Record<string, Record<string, number>> = {
  LANDING_PAGE: {
    heroHeading: 80,
    subheading: 160,
    eventDescription: 1000,
    programDetails: 300,
    eventDateAndTime: 100,
    callToAction: 30,
  },
  REGISTRATION_FORM: {
    formTitle: 80,
    formDescription: 500,
    fullNameField: 80,
    emailField: 80,
    phoneField: 30,
    programInterestField: 120,
    consentLabel: 300,
  },
};

export function getCharacterLimit(channelName: string, assetType: string, fieldName: string): number | undefined {
  if (assetType === "ADVERTISEMENT_COPY") {
    return channelName === "Google Search Ads"
      ? GOOGLE_ADVERTISEMENT_LIMITS[fieldName]
      : ADVERTISEMENT_LIMITS[fieldName];
  }
  return OTHER_LIMITS[assetType]?.[fieldName];
}

const forbidden = [
  /\b(?:guaranteed?|guarantees?|assures?|assured)\b.{0,35}\b(?:admission|acceptance|enrollment|job|jobs|employment|salary|career outcomes?|academic outcomes?|educational outcomes?|learning outcomes?)\b/i,
  /\b(?:admission|acceptance|enrollment|job|jobs|employment|salary|career outcomes?|academic outcomes?|educational outcomes?|learning outcomes?)\b.{0,35}\b(?:guaranteed?|guarantees?|assures?|assured)\b/i,
  /\b(?:we are|our university is|our institution is|our program is)\s+(?:#1|number 1|top-ranked|accredited|certified)\b/i,
];

export function validateAssetContent(
  channelName: string,
  assetType: string,
  content: Record<string, unknown>,
): FrontendValidationError[] {
  const errors: FrontendValidationError[] = [];
  const normalizedValue = (value: string) => value
    .replace(/\b(?:we\s+)?(?:cannot|can't|couldn't|do not|don't|does not|doesn't|never|not)\s+(?:guarantee|assure|promise)\b.{0,45}/gi, "")
    .replace(/\b(?:no|without)\s+(?:guarantee|assurance)\s+(?:of\s+)?[^.;,!?]{0,35}/gi, "");
  for (const [fieldName, value] of Object.entries(content)) {
    if (typeof value !== "string") continue;
    if (value.trim() === "") {
      errors.push({ fieldName, message: `${fieldName} cannot be empty.` });
    } else if (forbidden.some((pattern) => pattern.test(normalizedValue(value)))) {
      errors.push({ fieldName, message: "Content contains a prohibited guaranteed outcome claim." });
    }
    const maximumLength = getCharacterLimit(channelName, assetType, fieldName);
    if (maximumLength && value.length > maximumLength) {
      errors.push({
        fieldName,
        message: `Maximum ${maximumLength} characters.`,
        currentLength: value.length,
        maximumLength,
      });
    }
  }
  if (assetType === "REGISTRATION_FORM") {
    const fullName = content.fullNameField;
    const email = content.emailField;
    const consentKey = Object.keys(content).find((key) => /email.*consent|consent.*email/i.test(key));
    const consentValue = consentKey ? content[consentKey] : undefined;
    if (typeof fullName !== "string" || fullName.trim() === "") {
      errors.push({ fieldName: "fullNameField", message: "Full name field is required." });
    }
    if (typeof email !== "string" || email.trim() === "") {
      errors.push({ fieldName: "emailField", message: "Email address field is required." });
    }
    if (!consentKey || consentValue !== true || content.emailConsentType !== "checkbox") {
      errors.push({ fieldName: consentKey || "emailMarketingConsent", message: "Email consent must be an enabled checkbox." });
    }
  }
  return errors;
}
