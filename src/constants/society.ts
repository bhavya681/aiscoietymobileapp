/**
 * Static society identity shown in the app chrome.
 *
 * The backend does not expose a society-profile endpoint, so these values are
 * branding constants taken from the existing web application and the official
 * society knowledge document. They are not used for any financial data.
 */

export const SOCIETY = {
  name: process.env.EXPO_PUBLIC_SOCIETY_NAME?.trim() || "Palm Grove Residency",
  legalName: "Palm Grove Co-op Housing Society Ltd.",
  shortName: "Palm Grove",
  supportNote:
    "Contact your society administrator if you need help with your account.",
} as const;

export const QUICK_PROMPTS = [
  "What is my pending balance?",
  "Show my maintenance and payment history.",
  "What happens if I pay late?",
  "Show me my latest invoice.",
] as const;

export const QUICK_PROMPTS_SOCIETY_ADMIN = [
  "What is the total outstanding for this society?",
  "Show me the monthly collection report.",
  "Generate bills for next month.",
  "How do I configure interest and penalty rates?",
  "What are the overdue payments this month?",
  "Show me the financial period status.",
] as const;

export const QUICK_PROMPTS_PLATFORM_ADMIN = [
  "Show me platform-wide analytics.",
  "List all societies and their status.",
  "What are the top 5 societies by outstanding?",
  "Show me recent platform payments.",
  "How do I manage society administrators?",
  "Generate a platform financial summary.",
] as const;
