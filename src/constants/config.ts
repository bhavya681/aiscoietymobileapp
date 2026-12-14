/**
 * Runtime configuration.
 *
 * Only EXPO_PUBLIC_* variables are bundled into the app. Never put MongoDB,
 * JWT, or Gemini secrets here — those live exclusively on the server.
 */

const DEFAULT_API_URL = "https://aiscoietyproject-roan.vercel.app/api";

function normalizeBaseUrl(value: string | undefined): string {
  const raw = (value ?? "").trim();

  if (!raw) {
    return DEFAULT_API_URL;
  }

  return raw.replace(/\/+$/, "");
}

export const API_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);

export const REQUEST_TIMEOUT_MS = 25_000;

export const APP_NAME = "SocietyAI";

/**
 * Identifies native requests to the backend. The web app never sends this
 * header, so the backend can safely expose a mobile-friendly token response
 * without weakening the httpOnly cookie session used by the web client.
 */
export const MOBILE_CLIENT_HEADER = "X-Client-Platform";
export const MOBILE_CLIENT_VALUE = "mobile";

export const STORAGE_KEYS = {
  session: "societyai_session_v1",
  theme: "societyai_theme_v1",
  accent: "societyai_accent_v1",
  corners: "societyai_corners_v1",
  guardDuty: "societyai_guard_duty_v1",
  guardLocationQueue: "societyai_guard_location_queue_v1",
} as const;

export const MAX_CHAT_HISTORY = 20;

export const SOCIETY_CHAT_POLL_INTERVAL_MS = 4_000;

export const SOCIETY_CHAT_PAGE_SIZE = 50;

export const SOCIETY_CHAT_MAX_LENGTH = 2_000;
