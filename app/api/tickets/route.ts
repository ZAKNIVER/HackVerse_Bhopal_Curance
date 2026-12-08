import { NextRequest, NextResponse } from "next/server";
import {
  addTicket,
  getTickets,
  resetDemoTickets,
  updateTicket,
} from "@/lib/store";
import { uploadIncidentPhoto } from "@/lib/supabase";
import {
  CivicTicket,
  DEPARTMENT_META,
  GeminiAnalysis,
  IntakeSource,
  TicketStatus,
} from "@/lib/types";

export async function GET() {
  const tickets = await getTickets();
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "reset" | "create";
      source?: IntakeSource;
      citizenName?: string;
      rawDescription?: string;
      imageDataUrl?: string;
      coordinates?: [number, number];
      analysis?: GeminiAnalysis;
    };

    if (body.action === "reset") {
      const tickets = await resetDemoTickets();
      return NextResponse.json({ tickets });
    }

    if (!body.analysis) {
      return NextResponse.json(
        { error: "Missing Gemini analysis payload." },
        { status: 400 }
      );
    }

    const deptMeta = DEPARTMENT_META[body.analysis.department];
    const idNum = Math.floor(1050 + Math.random() * 8900);
    const ticketId = `NS-${idNum}`;
    const now = new Date().toISOString();

    const storedImageUrl = await uploadIncidentPhoto({
      ticketId,
      imageDataUrl: body.imageDataUrl,
    });

    const newTicket: CivicTicket = {
      id: ticketId,
      createdAt: now,
      updatedAt: now,
      source: body.source || "APP_CAMERA",
      citizenName: body.citizenName?.trim() || "Citizen Reporter",
      rawDescription: body.rawDescription || body.analysis.title,
      imageDataUrl: storedImageUrl,
      status: "OPEN",
      coordinates: body.coordinates || [77.411, 23.221],
      depotCoordinates: deptMeta.depotCoordinates,
      analysis: body.analysis,
    };

    const tickets = await addTicket(newTicket);
    return NextResponse.json({ ticket: newTicket, tickets }, { status: 201 });
  } catch (error) {
    console.error("[/api/tickets POST] error:", error);
    return NextResponse.json(
      { error: "Failed to save ticket." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      status?: TicketStatus;
      assignDefaultWorker?: boolean;
      citizenRating?: number;
      citizenFeedback?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Missing ticket id." }, { status: 400 });
    }

    const existing = (await getTickets()).find((t) => t.id === body.id);
    if (!existing) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const deptMeta = DEPARTMENT_META[existing.analysis.department];
    const patch: Partial<CivicTicket> = {};

    if (body.assignDefaultWorker) {
      patch.status = "ASSIGNED";
      patch.assignedWorker = deptMeta.workerName;
      patch.assignedWorkerId = deptMeta.workerId;
    }
    if (body.status) {
      patch.status = body.status;
    }
    if (typeof body.citizenRating === "number") {
      patch.citizenRating = body.citizenRating;
    }
    if (typeof body.citizenFeedback === "string") {
      patch.citizenFeedback = body.citizenFeedback;
    }

    const updated = await updateTicket(body.id, patch);
    const tickets = await getTickets();
    return NextResponse.json({ ticket: updated, tickets });
  } catch (error) {
    console.error("[/api/tickets PATCH] error:", error);
    return NextResponse.json(
      { error: "Failed to update ticket." },
      { status: 500 }
    );
  }
}
