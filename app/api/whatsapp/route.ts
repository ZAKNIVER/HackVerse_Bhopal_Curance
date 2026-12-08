import { NextRequest, NextResponse } from "next/server";
import { getTwilioConfig } from "@/lib/env";
import { analyzeCivicReport } from "@/lib/gemini";
import { geocodeLocation } from "@/lib/geocode";
import { addTicket } from "@/lib/store";
import { uploadIncidentPhoto } from "@/lib/supabase";
import { CivicTicket, DEPARTMENT_META } from "@/lib/types";

function escapeXml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

async function fetchTwilioMediaAsDataUrl(mediaUrl: string): Promise<string | undefined> {
  try {
    const twilio = getTwilioConfig();
    const headers: Record<string, string> = {};
    if (twilio.configured && twilio.accountSid && twilio.authToken) {
      const creds = Buffer.from(
        `${twilio.accountSid}:${twilio.authToken}`
      ).toString("base64");
      headers.Authorization = `Basic ${creds}`;
    }

    const res = await fetch(mediaUrl, { headers });
    if (!res.ok) return undefined;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch (err) {
    console.error("[Twilio MediaUrl0 fetch error]", err);
    return undefined;
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let bodyText = "";
    let fromPhone = "+91 98260 00000";
    let citizenName = "WhatsApp Citizen";
    let imageDataUrl: string | undefined;
    let isTwilio = false;

    if (contentType.includes("application/x-www-form-urlencoded")) {
      isTwilio = true;
      const form = await req.formData();
      bodyText = String(form.get("Body") || "").trim();
      fromPhone = String(form.get("From") || fromPhone);
      citizenName = String(form.get("ProfileName") || "WhatsApp Citizen");
      const mediaUrl0 = String(form.get("MediaUrl0") || "").trim();
      if (mediaUrl0) {
        imageDataUrl = await fetchTwilioMediaAsDataUrl(mediaUrl0);
      }
    } else {
      const json = (await req.json()) as {
        message?: string;
        from?: string;
        citizenName?: string;
        imageDataUrl?: string;
      };
      bodyText = json.message?.trim() || "";
      fromPhone = json.from || fromPhone;
      citizenName = json.citizenName || citizenName;
      imageDataUrl = json.imageDataUrl;
    }

    if (!bodyText && !imageDataUrl) {
      return NextResponse.json(
        { error: "Empty WhatsApp message." },
        { status: 400 }
      );
    }

    const { analysis, model, usedFallback } = await analyzeCivicReport({
      description: bodyText,
      imageDataUrl,
    });
    const coordinates = await geocodeLocation(analysis.extractedLocationText);
    const deptMeta = DEPARTMENT_META[analysis.department];
    const now = new Date().toISOString();
    const ticketId = `NS-${Math.floor(2000 + Math.random() * 7900)}`;

    const storedImageUrl = await uploadIncidentPhoto({
      ticketId,
      imageDataUrl,
    });

    const ticket: CivicTicket = {
      id: ticketId,
      createdAt: now,
      updatedAt: now,
      source: "WHATSAPP_BOT",
      citizenName,
      citizenPhone: fromPhone,
      rawDescription: bodyText || "WhatsApp Photo Report",
      imageDataUrl: storedImageUrl,
      status: "OPEN",
      coordinates,
      depotCoordinates: deptMeta.depotCoordinates,
      analysis,
    };

    const tickets = await addTicket(ticket);

    const replyText = [
      `✅ *CURANCE Ticket ${ticketId}*`,
      `*Issue:* ${analysis.title}`,
      `*Routed to:* ${deptMeta.label} (${analysis.priority.replace("_", " ")})`,
      `*Location:* ${analysis.extractedLocationText}`,
      ``,
      `🛡️ *Immediate Safety Advice:*`,
      ...analysis.citizenImmediateAdvice.map((a, i) => `${i + 1}. ${a}`),
      ``,
      `ETA: ~${analysis.estimatedFixMinutes} mins. You will get an instant resolution update here.`,
    ].join("\n");

    if (isTwilio) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(
        replyText
      )}</Message></Response>`;
      return new NextResponse(twiml, {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    return NextResponse.json({
      ticket,
      tickets,
      replyText,
      model,
      usedFallback,
    });
  } catch (error) {
    console.error("[/api/whatsapp] error:", error);
    return NextResponse.json(
      { error: "WhatsApp webhook processing failed." },
      { status: 500 }
    );
  }
}
