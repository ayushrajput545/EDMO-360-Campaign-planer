import type { ValidationAsset, ValidationError } from "../validation/globalValidation.js";
import { validateAssetContent } from "../validation/validationEngine.js";

export type { ValidationError } from "../validation/globalValidation.js";
export { hasProhibitedClaim } from "../validation/globalValidation.js";

export function validateAsset(asset: ValidationAsset): ValidationError[] {
  return validateAssetContent(asset);
}
