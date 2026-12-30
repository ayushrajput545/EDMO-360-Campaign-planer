export interface ExtractedCampaignBrief {
  eventType: string;
  program: string;
  title: string;
  eventDate: string;
  eventTime: string;
  targetAudience: string;
  registrationGoal: number;
  totalBudget: number;
}

export interface CampaignChatGenerator {
  extract(message: string): Promise<ExtractedCampaignBrief>;
}
