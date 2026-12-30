import type {
  GenerationContext,
  GeneratedAssetContent,
  TextGenerator,
  AssetType,
} from "../types/content-generation.js";

export class TemplateGenerator implements TextGenerator {
  async generate(
    context: GenerationContext,
    channelName: string,
    requestedAssetType?: AssetType,
  ): Promise<GeneratedAssetContent> {
    const date = new Date(context.eventDate).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
    const assetType = requestedAssetType || "ADVERTISEMENT_COPY";

    const content =
      assetType === "ADVERTISEMENT_COPY"
        ? {
            headline: `Explore ${context.program} at ${context.eventTitle}`,
            primaryText: `Join us for ${context.eventType} on ${date} at ${context.eventTime}. Learn more about ${context.program} and connect with the university community.`,
            description: `Designed for ${context.targetAudience}. Register by the event date to reserve your place.`,
            callToAction: "Register Now",
          }
        : assetType === "LANDING_PAGE"
          ? {
              heroHeading: `Discover ${context.program}`,
              subheading: `Attend ${context.eventTitle}`,
              eventDescription: `Explore ${context.program} through a professional ${context.eventType} designed for ${context.targetAudience}.`,
              programDetails: context.program,
              eventDateAndTime: `${date} at ${context.eventTime}`,
              benefitsOfAttending: [
                "Learn about the program in a clear, practical setting",
                "Ask questions of university representatives",
                "Explore next steps in the admissions process",
              ],
              callToAction: "Reserve Your Spot",
            }
          : {
              formTitle: `Register for ${context.eventTitle}`,
              formDescription: "Complete the form to receive event details and next-step information.",
              fullNameField: "Full name",
              emailField: "Email address",
              phoneField: "Phone number",
              programInterestField: "Program interest",
              mandatoryEmailMarketingConsent: true,
              emailConsentField: "emailMarketingConsent",
              emailConsentType: "checkbox",
              consentLabel: "I consent to receive email communications about this event and related programs.",
            };

    return { assetType, channelName, content };
  }
}
