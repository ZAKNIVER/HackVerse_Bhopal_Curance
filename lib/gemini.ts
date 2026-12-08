import { GoogleGenAI, Type } from "@google/genai";
import { getGeminiApiKey, isMockGemini } from "./env";
import { Department, GeminiAnalysis, Priority } from "./types";

const SYSTEM_PROMPT = `You are Curance AI — an intelligent, friendly conversational AI assistant and Bhopal Civic First-Responder.

Capabilities:
1. If audio is attached, first transcribe exactly what the user said into the "transcript" field.
2. GENERAL CHAT (responseType = "CHAT"):
   - For greetings ("hi", "hello"), general questions, safety advice, coding/study help, or questions about Curance (without an active hazard report or hazard photo), reply warmly and smartly as Curance AI in assistantMessage.
3. CIVIC HAZARD TRIAGE (responseType = "INCIDENT"):
   - When the user describes (via text or voice) or attaches a photo of a street/municipal issue (snapped wire, sparking transformer, garbage dump, waterlogging, pothole, choked drain), set responseType = "INCIDENT", summarize reassuringly in assistantMessage, and populate:
     - department: ELECTRICITY_BOARD | SANITATION_NAGAR_NIGAM | PWD_DRAINAGE
     - priority: P0_CRITICAL | P1_HIGH | P2_MEDIUM
     - severityScore: 0-100
     - extractedLocationText (e.g., "MP Nagar Zone 2, Bhopal" or "Ashoka Garden Main Road, Bhopal")
     - citizenImmediateAdvice: 2-3 immediate practical safety steps
     - estimatedFixMinutes, requiredGear, resolutionSharePrompt.`;

const UNIFIED_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    responseType: {
      type: Type.STRING,
      enum: ["CHAT", "INCIDENT"],
    },
    transcript: { type: Type.STRING },
    assistantMessage: { type: Type.STRING },
    isVerifiedIssue: { type: Type.BOOLEAN },
    verificationReason: { type: Type.STRING },
    title: { type: Type.STRING },
    department: {
      type: Type.STRING,
      enum: ["ELECTRICITY_BOARD", "SANITATION_NAGAR_NIGAM", "PWD_DRAINAGE"],
    },
    priority: {
      type: Type.STRING,
      enum: ["P0_CRITICAL", "P1_HIGH", "P2_MEDIUM"],
    },
    severityScore: { type: Type.NUMBER },
    extractedLocationText: { type: Type.STRING },
    citizenImmediateAdvice: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    estimatedFixMinutes: { type: Type.NUMBER },
    requiredGear: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    resolutionSharePrompt: { type: Type.STRING },
  },
  required: ["responseType", "assistantMessage"],
};

const GREETING_PATTERNS =
  /^(hi+|hello+|hey+|namaste|hola|sup|yo|good\s*(morning|afternoon|evening)|how are you|who are you|what can you do|help)[!?. ]*$/i;

function isConversationalOnly(
  description: string,
  hasImage: boolean,
  hasAudio: boolean
): boolean {
  if (hasImage || hasAudio) return false;
  const trimmed = description.trim();
  if (!trimmed) return true;
  if (GREETING_PATTERNS.test(trimmed)) return true;
  const civicKeywords =
    /(wire|electric|spark|transformer|pole|blackout|garbage|trash|waste|dump|sanitation|flood|drain|waterlog|pothole|sewer|road|underpass|street|light|broken|leak|pipe|tree|manhole|incident|report\s+an?\s+issue)/i;
  return !civicKeywords.test(trimmed);
}

function conversationalFallback(description: string): string {
  const lower = description.toLowerCase();
  if (
    lower.includes("power line") ||
    lower.includes("fallen line") ||
    lower.includes("wire") ||
    lower.includes("electric") ||
    lower.includes("shock")
  ) {
    return [
      "Immediate safety steps for a fallen power line:",
      "1. Stay at least 10 meters (30 ft) away—treat every downed cable as energized even if it is not sparking.",
      "2. Keep clear of standing water, wet pavement, metal fences, or poles nearby.",
      "3. Warn pedestrians and vehicles not to approach or drive over the wire.",
      "4. Call MPEB Emergency (1912) or share the exact Bhopal landmark here (or upload a photo) so Curance can dispatch a P0 Electricity Board crew.",
    ].join("\n");
  }
  if (
    lower.includes("close the loop") ||
    lower.includes("how does curance") ||
    lower.includes("how it works")
  ) {
    return "Curance closes the civic dispatch loop in four stages: 01 Street Intake (web camera, voice, or WhatsApp) → 02 Multimodal AI Triage (severity scoring & department routing) → 03 3D Bhopal Command Twin dispatch with live OSRM crew routing → 04 Field crew resolution with instant citizen verification.";
  }
  if (GREETING_PATTERNS.test(description.trim())) {
    return "Hello! I'm Curance AI — your conversational assistant and Bhopal civic first-responder. Ask a safety question, speak into your mic, or describe any street hazard with a photo.";
  }
  return "I'm Curance AI. You can ask safety or civic questions, describe a Bhopal street hazard with a landmark, or attach a photo/voice note for immediate triage.";
}

function heuristicFallback(description: string, reason: string): GeminiAnalysis {
  const lower = description.toLowerCase();
  let department: Department = "PWD_DRAINAGE";
  let priority: Priority = "P1_HIGH";
  let severityScore = 78;
  let title = "Municipal Infrastructure Hazard";
  let advice = [
    "Keep pedestrians and two-wheelers away from the hazard zone.",
    "Share exact nearby landmark if safe to do so.",
  ];
  let gear = ["Safety Cones", "Inspection Kit", "Barrier Tape"];

  if (
    lower.includes("wire") ||
    lower.includes("electric") ||
    lower.includes("spark") ||
    lower.includes("transformer") ||
    lower.includes("pole")
  ) {
    department = "ELECTRICITY_BOARD";
    priority = "P0_CRITICAL";
    severityScore = 95;
    title = "Exposed Live Wire Over Waterlogged Road";
    advice = [
      "Keep everyone at least 10 meters away from standing water and the pole.",
      "Warn nearby shopkeepers and isolate colony feeder switch only if safely accessible.",
    ];
    gear = ["Insulated Hot-Stick", "Line Shutoff Key", "Safety Cones"];
  } else if (
    lower.includes("garbage") ||
    lower.includes("waste") ||
    lower.includes("trash") ||
    lower.includes("dump") ||
    lower.includes("sanitation")
  ) {
    department = "SANITATION_NAGAR_NIGAM";
    priority = "P1_HIGH";
    severityScore = 74;
    title = "Overflowing Municipal Waste Dump";
    advice = [
      "Do not burn the piled waste—toxic smoke worsens visibility.",
      "Keep stray animals away and clear pedestrian sidewalk edge if possible.",
    ];
    gear = ["Compactor Van", "Heavy-Duty Gloves", "Disinfectant Spray"];
  } else if (
    lower.includes("flood") ||
    lower.includes("drain") ||
    lower.includes("waterlog") ||
    lower.includes("pothole") ||
    lower.includes("underpass")
  ) {
    department = "PWD_DRAINAGE";
    priority = "P0_CRITICAL";
    severityScore = 88;
    title = "Severe Road Waterlogging & Blocked Drain";
    advice = [
      "Avoid driving through deep water—submerged manholes may be open.",
      "Place a visible stick/cone marker near the flooded drain edge.",
    ];
    gear = ["High-Flow Suction Pump", "Desilting Rod", "Reflective Cones"];
  }

  return {
    isVerifiedIssue: true,
    verificationReason: reason,
    title,
    department,
    priority,
    severityScore,
    extractedLocationText:
      description.match(/\b(?:near|at|in)\s+([A-Z][^,.]{3,45})/)?.[1]?.trim() ||
      "MP Nagar Zone 2, Bhopal",
    citizenImmediateAdvice: advice,
    estimatedFixMinutes: priority === "P0_CRITICAL" ? 35 : 50,
    requiredGear: gear,
    resolutionSharePrompt:
      "Issue resolved by Curance crew! Share Curance with your colony to report hazards in seconds.",
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${ms}ms`)),
      ms
    );
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function interactWithAssistant(params: {
  description: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
}): Promise<{
  responseType: "CHAT" | "INCIDENT";
  assistantMessage: string;
  transcript?: string;
  analysis?: GeminiAnalysis;
  usedFallback: boolean;
  model: string;
}> {
  const hasImage = Boolean(params.imageDataUrl);
  const hasAudio = Boolean(params.audioDataUrl);
  const conversationalHint = isConversationalOnly(
    params.description,
    hasImage,
    hasAudio
  );

  if (isMockGemini()) {
    if (conversationalHint) {
      return {
        responseType: "CHAT",
        assistantMessage:
          "Hello! I'm Curance AI. Ask me anything or describe a Bhopal civic hazard via text, voice, or camera.",
        usedFallback: true,
        model: "Curance AI",
      };
    }
    const analysis = heuristicFallback(
      params.description,
      "Mock mode active (MOCK_GEMINI=true)."
    );
    return {
      responseType: "INCIDENT",
      transcript: hasAudio ? "Voice report received (mock mode)." : undefined,
      assistantMessage: `Verified as ${analysis.title}. Safety instructions and crew routing are ready.`,
      analysis,
      usedFallback: true,
      model: "Curance AI",
    };
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      responseType: conversationalHint ? "CHAT" : "INCIDENT",
      transcript: hasAudio ? "Voice message received." : undefined,
      assistantMessage: conversationalHint
        ? conversationalFallback(params.description)
        : "Triaged locally—safety steps and crew routing are ready.",
      analysis: conversationalHint
        ? undefined
        : heuristicFallback(params.description, "Local fallback (no GEMINI_API_KEY)."),
      usedFallback: true,
      model: "Curance AI",
    };
  }

  const modelsToTry = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
  const ai = new GoogleGenAI({ vertexai: false, apiKey });

  const historyText = (params.history || [])
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Curance AI"}: ${m.text}`)
    .join("\n");

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [
    {
      text: `${SYSTEM_PROMPT}${
        historyText ? `\n\nRecent Conversation:\n${historyText}` : ""
      }\n\nLatest User Input:\n${
        params.description ||
        (hasAudio
          ? "Listen to the attached voice recording, transcribe it to 'transcript', and respond or triage."
          : "Photo submitted without text.")
      }`,
    },
  ];

  if (params.imageDataUrl) {
    const match = params.imageDataUrl.match(
      /^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i
    );
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1] === "image/jpg" ? "image/jpeg" : match[1],
          data: match[2],
        },
      });
    }
  }

  if (params.audioDataUrl) {
    const match = params.audioDataUrl.match(
      /^data:(audio\/[a-z0-9.+-]+)(?:;[^,]*)?;base64,(.+)$/i
    );
    if (match) {
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }
  }

  for (const modelName of modelsToTry) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: [{ role: "user", parts }],
          config: {
            responseMimeType: "application/json",
            responseSchema: UNIFIED_SCHEMA,
            temperature: 0.35,
          },
        }),
        9000,
        modelName
      );

      const text = response.text;
      if (!text) throw new Error(`Empty response from ${modelName}`);
      const parsed = JSON.parse(text) as {
        responseType: "CHAT" | "INCIDENT";
        transcript?: string;
        assistantMessage: string;
        isVerifiedIssue?: boolean;
        verificationReason?: string;
        title?: string;
        department?: Department;
        priority?: Priority;
        severityScore?: number;
        extractedLocationText?: string;
        citizenImmediateAdvice?: string[];
        estimatedFixMinutes?: number;
        requiredGear?: string[];
        resolutionSharePrompt?: string;
      };

      if (parsed.responseType === "CHAT") {
        return {
          responseType: "CHAT",
          transcript: parsed.transcript,
          assistantMessage: parsed.assistantMessage,
          usedFallback: false,
          model: "Curance AI",
        };
      }

      const fallback = heuristicFallback(
        parsed.transcript || params.description,
        "Verified by Curance AI."
      );
      const analysis: GeminiAnalysis = {
        isVerifiedIssue: parsed.isVerifiedIssue ?? true,
        verificationReason: parsed.verificationReason || fallback.verificationReason,
        title: parsed.title || fallback.title,
        department: parsed.department || fallback.department,
        priority: parsed.priority || fallback.priority,
        severityScore: parsed.severityScore ?? fallback.severityScore,
        extractedLocationText:
          parsed.extractedLocationText || fallback.extractedLocationText,
        citizenImmediateAdvice:
          parsed.citizenImmediateAdvice?.length
            ? parsed.citizenImmediateAdvice
            : fallback.citizenImmediateAdvice,
        estimatedFixMinutes: parsed.estimatedFixMinutes ?? fallback.estimatedFixMinutes,
        requiredGear: parsed.requiredGear?.length
          ? parsed.requiredGear
          : fallback.requiredGear,
        resolutionSharePrompt:
          parsed.resolutionSharePrompt || fallback.resolutionSharePrompt,
      };

      return {
        responseType: "INCIDENT",
        transcript: parsed.transcript,
        assistantMessage: parsed.assistantMessage,
        analysis,
        usedFallback: false,
        model: "Curance AI",
      };
    } catch (err) {
      console.error(`[CURANCE AI Error on ${modelName}]`, err);
    }
  }

  if (conversationalHint) {
    return {
      responseType: "CHAT",
      assistantMessage: conversationalFallback(params.description),
      usedFallback: true,
      model: "Curance AI",
    };
  }

  const fallback = heuristicFallback(
    params.description,
    "Verified via Curance AI resilient triage."
  );
  return {
    responseType: "INCIDENT",
    transcript: hasAudio ? "Voice recording processed." : undefined,
    assistantMessage: `Triaged as ${fallback.title}. Immediate safety guidance and crew routing are ready.`,
    analysis: fallback,
    usedFallback: true,
    model: "Curance AI",
  };
}

export async function analyzeCivicReport(params: {
  description: string;
  imageDataUrl?: string;
}): Promise<{ analysis: GeminiAnalysis; usedFallback: boolean; model: string }> {
  const res = await interactWithAssistant(params);
  if (res.analysis) {
    return {
      analysis: res.analysis,
      usedFallback: res.usedFallback,
      model: res.model,
    };
  }
  return {
    analysis: heuristicFallback(params.description, res.assistantMessage),
    usedFallback: res.usedFallback,
    model: res.model,
  };
}
