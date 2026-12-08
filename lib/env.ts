import dotenv from "dotenv";
import path from "path";

let loaded = false;

export function ensureEnvLoaded() {
  if (loaded) return;
  dotenv.config({ path: path.resolve(process.cwd(), "keys", ".env") });
  dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
  loaded = true;
}

export function getGeminiApiKey(): string | undefined {
  ensureEnvLoaded();
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "your_google_ai_studio_api_key_here" || key === "AIzaSy...") {
    return undefined;
  }
  return key;
}

export function isMockGemini(): boolean {
  ensureEnvLoaded();
  return process.env.MOCK_GEMINI?.trim().toLowerCase() === "true";
}

export function getSupabaseConfig() {
  ensureEnvLoaded();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const validUrl = url && url.startsWith("https://") && !url.includes("<project-ref>");
  const validSecret = secretKey && !secretKey.includes("...");
  return {
    configured: Boolean(validUrl && validSecret),
    url: validUrl ? url : undefined,
    publishableKey:
      publishableKey && !publishableKey.includes("...") ? publishableKey : undefined,
    secretKey: validSecret ? secretKey : undefined,
  };
}

export function getTwilioConfig() {
  ensureEnvLoaded();
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const configured = Boolean(
    sid && token && !sid.includes("...") && !token.includes("...")
  );
  return {
    configured,
    accountSid: configured ? sid : undefined,
    authToken: configured ? token : undefined,
  };
}

export function getNominatimUserAgent(): string {
  ensureEnvLoaded();
  return (
    process.env.NOMINATIM_USER_AGENT?.trim() ||
    "NagarSync-Bhopal/1.0 (hackathon@nagarsync.local)"
  );
}
