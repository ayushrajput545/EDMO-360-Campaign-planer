import type { ValidationAsset, ValidationError } from "./globalValidation.js";
import { validateGlobalFields } from "./globalValidation.js";
import { validateRegistrationForm } from "./registrationFormValidation.js";
import { validateChannelCharacterLimits } from "./channelCharacterValidation.js";

export function validateAssetContent(asset: ValidationAsset): ValidationError[] {
  return [
    ...validateGlobalFields(asset),
    ...validateChannelCharacterLimits(asset),
    ...validateRegistrationForm(asset),
  ];
}
