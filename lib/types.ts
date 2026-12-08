export type Department =
  | "ELECTRICITY_BOARD"
  | "SANITATION_NAGAR_NIGAM"
  | "PWD_DRAINAGE";

export type Priority = "P0_CRITICAL" | "P1_HIGH" | "P2_MEDIUM";

export type TicketStatus = "OPEN" | "ASSIGNED" | "RESOLVED";

export type IntakeSource = "APP_CAMERA" | "APP_VOICE" | "WHATSAPP_BOT" | "SAMPLE_CASE";

export interface GeminiAnalysis {
  isVerifiedIssue: boolean;
  verificationReason: string;
  title: string;
  department: Department;
  priority: Priority;
  severityScore: number;
  extractedLocationText: string;
  citizenImmediateAdvice: string[];
  estimatedFixMinutes: number;
  requiredGear: string[];
  resolutionSharePrompt: string;
}

export interface AssistantResponse {
  responseType: "CHAT" | "INCIDENT";
  assistantMessage: string;
  transcript?: string;
  analysis?: GeminiAnalysis;
  coordinates?: [number, number];
  usedFallback: boolean;
  model: string;
}

export interface CivicTicket {
  id: string;
  createdAt: string;
  updatedAt: string;
  source: IntakeSource;
  citizenName: string;
  citizenPhone?: string;
  rawDescription: string;
  imageDataUrl?: string;
  status: TicketStatus;
  assignedWorker?: string;
  assignedWorkerId?: string;
  coordinates: [number, number]; // [lng, lat]
  depotCoordinates: [number, number]; // [lng, lat]
  analysis: GeminiAnalysis;
  citizenRating?: number;
  citizenFeedback?: string;
}

export const DEPARTMENT_META: Record<
  Department,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeBg: string;
    workerName: string;
    workerId: string;
    depotName: string;
    depotCoordinates: [number, number];
  }
> = {
  ELECTRICITY_BOARD: {
    label: "Electricity Board (MPEB)",
    shortLabel: "Electricity",
    color: "#FB7185",
    badgeBg: "bg-rose-400/15 text-rose-200 border-rose-400/30",
    workerName: "Ramesh Verma (Line Crew #4)",
    workerId: "CREW-EL-04",
    depotName: "Ashoka Garden Sub-Station",
    depotCoordinates: [77.4328, 23.2545],
  },
  SANITATION_NAGAR_NIGAM: {
    label: "Nagar Nigam Sanitation",
    shortLabel: "Sanitation",
    color: "#F5C451",
    badgeBg: "bg-amber-300/15 text-amber-200 border-amber-300/30",
    workerName: "Imran Khan (Rapid Van #2)",
    workerId: "CREW-SN-02",
    depotName: "MP Nagar Zone-1 Yard",
    depotCoordinates: [77.4337, 23.2345],
  },
  PWD_DRAINAGE: {
    label: "PWD & Storm Drainage",
    shortLabel: "PWD / Drainage",
    color: "#34D399",
    badgeBg: "bg-emerald-400/15 text-emerald-200 border-emerald-400/30",
    workerName: "Suresh Patel (Pump Unit #7)",
    workerId: "CREW-PW-07",
    depotName: "Habibganj PWD Depot",
    depotCoordinates: [77.4392, 23.2292],
  },
};
