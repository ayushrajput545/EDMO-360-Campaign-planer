export interface ChannelConfiguration {
  channelName: string;
  audience: string;
  objective: string;
  reason: string;
  budgetPercentage: number;
  costPerRegistration: number;
}

export const RECOMMENDATION_CHANNELS: readonly ChannelConfiguration[] = [
  {
    channelName: "Meta Ads",
    audience: "Prospective students across broad demographic and interest segments",
    objective: "Generate awareness and qualified registration",
    reason: "Strong visual reach and precise audience targeting for enrollment campaigns.",
    budgetPercentage: 0.30,
    costPerRegistration: 10,
  },
  {
    channelName: "LinkedIn Ads",
    audience: "Professionals, parents, and career-changing prospects",
    objective: "Reach high-intent professional and postgraduate audiences",
    reason: "Useful when programs target experienced professionals or specialized fields.",
    budgetPercentage: 0.15,
    costPerRegistration: 18,
  },
  {
    channelName: "Google Search Ads",
    audience: "Users actively searching for related programs and events",
    objective: "Capture high-intent registrations",
    reason: "Connects campaigns with prospects already searching for relevant programs.",
    budgetPercentage: 0.25,
    costPerRegistration: 12,
  },
  {
    channelName: "Retargeting Ads",
    audience: "Previous website visitors and engaged campaign viewers",
    objective: "Recover interested prospects",
    reason: "Re-engages people who showed interest but have not registered.",
    budgetPercentage: 0.10,
    costPerRegistration: 8,
  },
  {
    channelName: "Organic Social Media",
    audience: "Current followers and their networks",
    objective: "Build awareness and organic engagement",
    reason: "Extends reach through relevant community content with no incremental media cost.",
    budgetPercentage: 0.10,
    costPerRegistration: 4,
  },
  {
    channelName: "Email Marketing",
    audience: "Existing leads, subscribers, and prior event attendees",
    objective: "Convert warm prospects into registrations",
    reason: "Cost-effective outreach to prospects who already know the institution.",
    budgetPercentage: 0.10,
    costPerRegistration: 5,
  },
] as const;
