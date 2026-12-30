export type AssetType = "ADVERTISEMENT_COPY" | "LANDING_PAGE" | "REGISTRATION_FORM";
export type AssetStatus = "GENERATED" | "REGENERATING" | "FAILED" | "APPROVED";

export interface GenerationContext {
  eventType: string;
  program: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  targetAudience: string;
  registrationGoal: number;
  totalBudget: number;
  selectedChannels: string[];
}

export interface TextGenerator {
  generate(
    context: GenerationContext,
    channelName: string,
    assetType?: AssetType,
  ): Promise<GeneratedAssetContent>;
}

export interface GeneratedAssetContent {
  assetType: AssetType;
  channelName: string;
  content: Record<string, unknown>;
}
