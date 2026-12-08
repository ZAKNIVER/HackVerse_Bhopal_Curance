import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./env";

let cachedAdmin: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured || !cfg.url || !cfg.secretKey) return null;
  if (!cachedAdmin) {
    cachedAdmin = createClient(cfg.url, cfg.secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedAdmin;
}

export async function uploadIncidentPhoto(params: {
  ticketId: string;
  imageDataUrl?: string;
}): Promise<string | undefined> {
  if (!params.imageDataUrl) return undefined;
  const admin = getSupabaseAdmin();
  if (!admin) return params.imageDataUrl; // Local fallback keeps data URL

  const match = params.imageDataUrl.match(
    /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i
  );
  if (!match) return params.imageDataUrl;

  const mime = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  const ext = mime.split("/")[1] || "jpg";
  const buffer = Buffer.from(match[2], "base64");
  const filePath = `${params.ticketId}-${Date.now()}.${ext}`;

  const { error } = await admin.storage
    .from("incident-photos")
    .upload(filePath, buffer, { contentType: mime, upsert: true });

  if (error) {
    console.error("[Supabase Storage upload error]", error.message);
    return params.imageDataUrl;
  }

  const { data } = admin.storage.from("incident-photos").getPublicUrl(filePath);
  return data.publicUrl;
}
