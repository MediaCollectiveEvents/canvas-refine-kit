export const consentVersion = "communications-email-v1";
export const consentWording = "I agree to receive emails from The Media Collective (operated by Modula Media Ltd), including event invitations, industry news and insights, newsletters, networking opportunities, community initiatives and information about relevant industry partnerships, products and services.";

export const communicationPurposes = {
  events: "Event invitations and networking opportunities",
  insights: "Industry news, insights, newsletters and community initiatives",
  commercial: "Relevant industry partnerships, products and services",
} as const;

export type CommunicationPurpose = keyof typeof communicationPurposes;

export const preferenceWording = "By ticking and saving a preference, you agree to receive that type of email from The Media Collective, operated by Modula Media Ltd.";

export const purposeKeys = Object.keys(communicationPurposes) as CommunicationPurpose[];
export type ConsentSelection = CommunicationPurpose[];
export function isConsentSelection(value: unknown): value is ConsentSelection {
  return Array.isArray(value) && value.length <= purposeKeys.length &&
    new Set(value).size === value.length && value.every(key => purposeKeys.includes(key));
}
