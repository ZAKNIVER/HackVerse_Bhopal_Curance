import { NextRequest, NextResponse } from "next/server";
import { interactWithAssistant } from "@/lib/gemini";
import { geocodeLocation } from "@/lib/geocode";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      description?: string;
      imageDataUrl?: string;
      audioDataUrl?: string;
      history?: Array<{ role: "user" | "assistant"; text: string }>;
    };

    const description = body.description?.trim() || "";
    if (!description && !body.imageDataUrl && !body.audioDataUrl) {
      return NextResponse.json(
        { error: "Say hello, speak into the mic, or attach a photo to analyze." },
        { status: 400 }
      );
    }

    const result = await interactWithAssistant({
      description,
      imageDataUrl: body.imageDataUrl,
      audioDataUrl: body.audioDataUrl,
      history: body.history,
    });

    if (result.responseType === "CHAT" || !result.analysis) {
      return NextResponse.json({
        responseType: "CHAT",
        transcript: result.transcript,
        assistantMessage: result.assistantMessage,
        usedFallback: result.usedFallback,
        model: result.model,
      });
    }

    const coordinates = await geocodeLocation(result.analysis.extractedLocationText);

    return NextResponse.json({
      responseType: "INCIDENT",
      transcript: result.transcript,
      assistantMessage: result.assistantMessage,
      analysis: result.analysis,
      coordinates,
      usedFallback: result.usedFallback,
      model: result.model,
    });
  } catch (error) {
    console.error("[/api/analyze] error:", error);
    return NextResponse.json(
      { error: "Failed to process message." },
      { status: 500 }
    );
  }
}
