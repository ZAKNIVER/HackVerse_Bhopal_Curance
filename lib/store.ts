import fs from "fs";
import path from "path";
import { getSupabaseAdmin } from "./supabase";
import { CivicTicket, DEPARTMENT_META, GeminiAnalysis, IntakeSource, TicketStatus } from "./types";

const DATA_DIR = path.resolve(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "tickets.json");

function createSeedTickets(): CivicTicket[] {
  const now = Date.now();
  return [
    {
      id: "NS-1042",
      createdAt: new Date(now - 24 * 60_000).toISOString(),
      updatedAt: new Date(now - 10 * 60_000).toISOString(),
      source: "WHATSAPP_BOT",
      citizenName: "Priya Sharma",
      citizenPhone: "+91 98260 44120",
      rawDescription:
        "Overflowing garbage bin outside DB Mall bus stop blocking half the lane and attracting stray cattle.",
      status: "ASSIGNED",
      assignedWorker: DEPARTMENT_META.SANITATION_NAGAR_NIGAM.workerName,
      assignedWorkerId: DEPARTMENT_META.SANITATION_NAGAR_NIGAM.workerId,
      coordinates: [77.4299, 23.2339],
      depotCoordinates: DEPARTMENT_META.SANITATION_NAGAR_NIGAM.depotCoordinates,
      analysis: {
        isVerifiedIssue: true,
        verificationReason:
          "Overflowing municipal waste bin spilling onto active carriageway.",
        title: "Overflowing Waste Bin Blocking Bus Lane",
        department: "SANITATION_NAGAR_NIGAM",
        priority: "P1_HIGH",
        severityScore: 74,
        extractedLocationText: "DB City Mall Bus Stop, MP Nagar, Bhopal",
        citizenImmediateAdvice: [
          "Avoid standing downwind of the spill or letting children near the curb.",
          "Alert nearby shopkeepers not to burn the waste—rapid compactor van is dispatched.",
        ],
        estimatedFixMinutes: 35,
        requiredGear: ["Compactor Truck", "Heavy-Duty Gloves", "Bleaching Powder"],
        resolutionSharePrompt:
          "Sanitation team cleared DB Mall Bus Stop! Help keep Bhopal clean—report issues in 10 seconds with Curance.",
      },
    },
    {
      id: "NS-1041",
      createdAt: new Date(now - 52 * 60_000).toISOString(),
      updatedAt: new Date(now - 18 * 60_000).toISOString(),
      source: "APP_CAMERA",
      citizenName: "Ankit Tiwari",
      rawDescription:
        "Choked storm drain near Kolar Road turning causing knee-deep waterlogging after rain.",
      status: "OPEN",
      coordinates: [77.4192, 23.2087],
      depotCoordinates: DEPARTMENT_META.PWD_DRAINAGE.depotCoordinates,
      analysis: {
        isVerifiedIssue: true,
        verificationReason:
          "Blocked storm-water grate with stagnant road flooding visible.",
        title: "Choked Storm Drain & Road Waterlogging",
        department: "PWD_DRAINAGE",
        priority: "P1_HIGH",
        severityScore: 81,
        extractedLocationText: "Kolar Road Crossing, Bhopal",
        citizenImmediateAdvice: [
          "Do not drive two-wheelers through the submerged curb—open manhole risk.",
          "Divert pedestrians onto the raised footpath until pump unit arrives.",
        ],
        estimatedFixMinutes: 50,
        requiredGear: ["Suction Pump", "Drain Desilting Rod", "Reflective Barricades"],
        resolutionSharePrompt:
          "PWD cleared the Kolar Road storm drain! Share Curance with your colony WhatsApp group.",
      },
    },
  ];
}

interface SupabaseReportRow {
  id: string;
  created_at: string;
  updated_at: string;
  source: IntakeSource;
  citizen_name: string;
  citizen_phone?: string | null;
  raw_description: string;
  image_url?: string | null;
  status: TicketStatus;
  assigned_worker?: string | null;
  assigned_worker_id?: string | null;
  coordinates: [number, number];
  depot_coordinates: [number, number];
  analysis: GeminiAnalysis;
  citizen_rating?: number | null;
  citizen_feedback?: string | null;
}

function fromRow(row: SupabaseReportRow): CivicTicket {
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    source: row.source,
    citizenName: row.citizen_name,
    citizenPhone: row.citizen_phone || undefined,
    rawDescription: row.raw_description,
    imageDataUrl: row.image_url || undefined,
    status: row.status,
    assignedWorker: row.assigned_worker || undefined,
    assignedWorkerId: row.assigned_worker_id || undefined,
    coordinates: row.coordinates,
    depotCoordinates: row.depot_coordinates,
    analysis: row.analysis,
    citizenRating: row.citizen_rating ?? undefined,
    citizenFeedback: row.citizen_feedback ?? undefined,
  };
}

function toRow(t: CivicTicket): SupabaseReportRow {
  return {
    id: t.id,
    created_at: t.createdAt,
    updated_at: t.updatedAt,
    source: t.source,
    citizen_name: t.citizenName,
    citizen_phone: t.citizenPhone || null,
    raw_description: t.rawDescription,
    image_url: t.imageDataUrl || null,
    status: t.status,
    assigned_worker: t.assignedWorker || null,
    assigned_worker_id: t.assignedWorkerId || null,
    coordinates: t.coordinates,
    depot_coordinates: t.depotCoordinates,
    analysis: t.analysis,
    citizen_rating: t.citizenRating ?? null,
    citizen_feedback: t.citizenFeedback ?? null,
  };
}

function ensureLocalFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(createSeedTickets(), null, 2), "utf-8");
  }
}

function getLocalTickets(): CivicTicket[] {
  ensureLocalFile();
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf-8")) as CivicTicket[];
    return Array.isArray(parsed) ? parsed : createSeedTickets();
  } catch {
    return createSeedTickets();
  }
}

function saveLocalTickets(tickets: CivicTicket[]) {
  ensureLocalFile();
  fs.writeFileSync(STORE_PATH, JSON.stringify(tickets, null, 2), "utf-8");
}

export async function getTickets(): Promise<CivicTicket[]> {
  const admin = getSupabaseAdmin();
  if (admin) {
    const { data, error } = await admin
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      if (data.length === 0) {
        const seeded = createSeedTickets();
        const { error: seedError } = await admin.from("reports").insert(seeded.map(toRow));
        if (!seedError) return seeded;
        return getLocalTickets();
      }
      return (data as SupabaseReportRow[]).map(fromRow);
    }
  }
  return getLocalTickets();
}

export async function addTicket(ticket: CivicTicket): Promise<CivicTicket[]> {
  const admin = getSupabaseAdmin();
  if (admin) {
    const { error } = await admin.from("reports").insert(toRow(ticket));
    if (!error) return getTickets();
  }
  const updated = [ticket, ...getLocalTickets()];
  saveLocalTickets(updated);
  return updated;
}

export async function updateTicket(
  id: string,
  patch: Partial<CivicTicket>
): Promise<CivicTicket | null> {
  const now = new Date().toISOString();
  const admin = getSupabaseAdmin();
  if (admin) {
    const dbPatch: Partial<SupabaseReportRow> = { updated_at: now };
    if (patch.status) dbPatch.status = patch.status;
    if (patch.assignedWorker !== undefined) dbPatch.assigned_worker = patch.assignedWorker;
    if (patch.assignedWorkerId !== undefined) dbPatch.assigned_worker_id = patch.assignedWorkerId;
    if (patch.citizenRating !== undefined) dbPatch.citizen_rating = patch.citizenRating;
    if (patch.citizenFeedback !== undefined) dbPatch.citizen_feedback = patch.citizenFeedback;

    const { data, error } = await admin
      .from("reports")
      .update(dbPatch)
      .eq("id", id)
      .select()
      .single();
    if (!error && data) return fromRow(data as SupabaseReportRow);
  }

  const list = getLocalTickets();
  const idx = list.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, updatedAt: now };
  saveLocalTickets(list);
  return list[idx];
}

export async function resetDemoTickets(): Promise<CivicTicket[]> {
  const seeded = createSeedTickets();
  const admin = getSupabaseAdmin();
  if (admin) {
    await admin.from("reports").delete().neq("id", "");
    await admin.from("reports").insert(seeded.map(toRow));
    return seeded;
  }
  saveLocalTickets(seeded);
  return seeded;
}
