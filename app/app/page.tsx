"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { createClient } from "@supabase/supabase-js";
import {
  Camera,
  CheckCircle2,
  Mic,
  RotateCcw,
  Share2,
  Square,
  Star,
  Upload,
} from "lucide-react";
import WhatsAppModal from "@/components/WhatsAppModal";
import { SAMPLE_CASES } from "@/lib/samples";
import {
  AssistantResponse,
  CivicTicket,
  DEPARTMENT_META,
  Department,
  GeminiAnalysis,
  IntakeSource,
} from "@/lib/types";

const GodsEyeMap = dynamic(() => import("@/components/GodsEyeMap"), {
  ssr: false,
  loading: () => (
    <div className="font-mono-sys flex h-[540px] items-center justify-center border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] text-xs uppercase text-[#787570]">
      LOADING MAPLIBRE 3D BHOPAL...
    </div>
  ),
});

type Role = "CITIZEN" | "COORDINATOR" | "WORKER";

function StatusBadge({
  status,
  priority,
}: {
  status: CivicTicket["status"];
  priority?: CivicTicket["analysis"]["priority"];
}) {
  if (status === "RESOLVED") {
    return (
      <span className="font-mono-sys inline-flex items-center gap-1.5 border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#15803D]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
        RESOLVED
      </span>
    );
  }
  if (status === "ASSIGNED") {
    return (
      <span className="font-mono-sys inline-flex items-center gap-1.5 border border-[rgba(180,83,9,0.3)] bg-[#FFFFFF] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#B45309]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
        DISPATCHED
      </span>
    );
  }
  const isP0 = priority === "P0_CRITICAL";
  return (
    <span
      className={`font-mono-sys inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
        isP0
          ? "border-[#C81E1E] bg-[#FFFFFF] text-[#C81E1E]"
          : "border-[rgba(14,14,14,0.2)] bg-[#FFFFFF] text-[#0E0E0E]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isP0 ? "bg-[#C81E1E]" : "bg-[#0E0E0E]"
        }`}
      />
      OPEN
    </span>
  );
}

function UnifiedAppInner() {
  const searchParams = useSearchParams();
  const [role, setRole] = useState<Role>("CITIZEN");
  const [tickets, setTickets] = useState<CivicTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState<Department | "ALL">("ALL");
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const [citizenName, setCitizenName] = useState("Aarav Verma");
  const [description, setDescription] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [sourceType, setSourceType] = useState<IntakeSource>("APP_CAMERA");
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [chatReply, setChatReply] = useState<string | null>(null);
  const [previewAnalysis, setPreviewAnalysis] = useState<{
    analysis: GeminiAnalysis;
    coordinates: [number, number];
    model: string;
    usedFallback: boolean;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await fetch("/api/tickets", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { tickets: CivicTicket[] };
        setTickets(data.tickets);
        setSelectedTicketId((prev) =>
          prev && data.tickets.some((t) => t.id === prev)
            ? prev
            : data.tickets[0]?.id || null
        );
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    const timer = setInterval(fetchTickets, 3500);

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    if (sbUrl && sbKey && sbUrl.startsWith("https://")) {
      const client = createClient(sbUrl, sbKey);
      channel = client
        .channel("nagar-sync-reports")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "reports" },
          () => {
            fetchTickets();
          }
        )
        .subscribe();
    }

    return () => {
      clearInterval(timer);
      if (channel) channel.unsubscribe();
      if (timerRef.current) clearInterval(timerRef.current);
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [fetchTickets]);

  useEffect(() => {
    if (searchParams.get("whatsapp") === "1") {
      setWhatsappOpen(true);
    }
  }, [searchParams]);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      showToast("Camera unavailable—use photo upload or sample cases.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  function compressImageToJpeg(
    img: HTMLImageElement | HTMLVideoElement,
    w: number,
    h: number
  ) {
    const scale = Math.min(1, 1280 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.75);
    }
    return undefined;
  }

  function captureSnapshot() {
    if (!videoRef.current) return;
    const compressed = compressImageToJpeg(
      videoRef.current,
      videoRef.current.videoWidth || 640,
      videoRef.current.videoHeight || 480
    );
    if (compressed) {
      setImageDataUrl(compressed);
      setSourceType("APP_CAMERA");
      stopCamera();
      showToast("FRAME CAPTURED.");
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const img = new Image();
        img.onload = () => {
          setImageDataUrl(
            compressImageToJpeg(img, img.width, img.height) ||
              (reader.result as string)
          );
          setSourceType("APP_CAMERA");
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  async function toggleMicRecording() {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Audio recording not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        audioStreamRef.current = null;
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            runGeminiAudio(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      setRecording(false);
      showToast("Microphone permission denied.");
    }
  }

  async function runGeminiAudio(audioDataUrl: string) {
    setAnalyzing(true);
    setPreviewAnalysis(null);
    setChatReply(null);
    setSourceType("APP_VOICE");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, audioDataUrl }),
      });
      const data = (await res.json()) as AssistantResponse & { error?: string };
      if (!res.ok) {
        showToast(data.error || "Voice analysis failed.");
        return;
      }
      if (data.transcript) setDescription(data.transcript);
      if (data.responseType === "CHAT" || !data.analysis) {
        setChatReply(data.assistantMessage);
      } else {
        setPreviewAnalysis({
          analysis: data.analysis,
          coordinates: data.coordinates || [77.4326, 23.2335],
          model: data.model,
          usedFallback: data.usedFallback,
        });
      }
    } catch {
      showToast("Network error analyzing voice.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function runGeminiAnalysis(
    customDesc?: string,
    customSource?: IntakeSource
  ) {
    const textToAnalyze = customDesc ?? description;
    if (!textToAnalyze.trim() && !imageDataUrl) {
      showToast("Enter a message, capture a photo, or click a Sample Case.");
      return;
    }
    setAnalyzing(true);
    setPreviewAnalysis(null);
    setChatReply(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: textToAnalyze,
          imageDataUrl,
        }),
      });
      const data = (await res.json()) as AssistantResponse & { error?: string };
      if (!res.ok) {
        showToast(data.error || "Curance AI analysis failed.");
        return;
      }

      if (data.responseType === "CHAT" || !data.analysis) {
        setChatReply(data.assistantMessage);
      } else {
        setPreviewAnalysis({
          analysis: data.analysis,
          coordinates: data.coordinates || [77.4326, 23.2335],
          model: data.model,
          usedFallback: data.usedFallback,
        });
      }
      if (customSource) setSourceType(customSource);
    } catch {
      showToast("Network error during Curance AI analysis.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function submitAnalyzedTicket() {
    if (!previewAnalysis || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          source: sourceType,
          citizenName,
          rawDescription: description || previewAnalysis.analysis.title,
          imageDataUrl,
          coordinates: previewAnalysis.coordinates,
          analysis: previewAnalysis.analysis,
        }),
      });
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets: CivicTicket[];
      };
      if (res.ok && data.ticket) {
        setTickets(data.tickets);
        setSelectedTicketId(data.ticket.id);
        setPreviewAnalysis(null);
        setDescription("");
        setImageDataUrl(undefined);
        showToast(
          `DISPATCHED ${data.ticket.id} → ${
            DEPARTMENT_META[data.ticket.analysis.department].shortLabel.toUpperCase()
          }`
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function assignWorker(ticketId: string) {
    const res = await fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ticketId, assignDefaultWorker: true }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets: CivicTicket[];
      };
      setTickets(data.tickets);
      setSelectedTicketId(ticketId);
      showToast(`CREW ASSIGNED // ${ticketId}`);
    }
  }

  async function markResolved(ticketId: string) {
    const res = await fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ticketId, status: "RESOLVED" }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets: CivicTicket[];
      };
      setTickets(data.tickets);
      setSelectedTicketId(ticketId);
      showToast(`${ticketId} RESOLVED // CITIZEN NOTIFIED`);
    }
  }

  async function submitRating(ticketId: string, rating: number) {
    const res = await fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: ticketId,
        citizenRating: rating,
        citizenFeedback: "Verified resolved by citizen!",
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets: CivicTicket[];
      };
      setTickets(data.tickets);
      showToast("FEEDBACK LOGGED.");
    }
  }

  async function resetDemo() {
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets: CivicTicket[];
      };
      setTickets(data.tickets);
      setSelectedTicketId(data.tickets[0]?.id || null);
      setPreviewAnalysis(null);
      setChatReply(null);
      showToast("DEMO QUEUE RESET.");
    }
  }

  const selectedTicket =
    tickets.find((t) => t.id === selectedTicketId) || tickets[0] || null;

  const filteredTickets =
    deptFilter === "ALL"
      ? tickets
      : tickets.filter((t) => t.analysis.department === deptFilter);

  const workerTickets = tickets.filter(
    (t) => t.status === "ASSIGNED" || t.status === "RESOLVED"
  );

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const activeCount = tickets.filter((t) => t.status === "ASSIGNED").length;
  const closedCount = tickets.filter((t) => t.status === "RESOLVED").length;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E0E0E]">
      <header className="sticky top-0 z-40 min-h-16 w-full border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-8 lg:h-16 lg:flex-nowrap lg:py-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              prefetch={true}
              className="font-mono-sys text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#787570] transition-colors hover:text-[#0E0E0E]"
            >
              ← GALLERY
            </Link>
            <div className="flex items-center gap-2 text-[#0E0E0E]">
              <span className="font-editorial text-lg sm:text-xl font-normal tracking-[-0.02em]">
                CURANCE
              </span>
              <span className="font-mono-sys hidden sm:inline text-[10px] uppercase tracking-[0.18em] text-[#787570]">
                // 3D COMMAND
              </span>
            </div>
          </div>

          <div className="order-3 grid w-full grid-cols-3 border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] lg:order-2 lg:flex lg:w-auto">
            {(
              [
                { id: "CITIZEN", label: "01 CITIZEN" },
                { id: "COORDINATOR", label: "02 COORDINATOR" },
                { id: "WORKER", label: "03 FIELD WORKER" },
              ] as Array<{ id: Role; label: string }>
            ).map((tab, idx) => (
              <button
                key={tab.id}
                onClick={() => setRole(tab.id)}
                className={`font-mono-sys px-1.5 py-2 text-[9px] font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer sm:px-4 sm:text-[11px] sm:tracking-[0.14em] ${
                  idx > 0 ? "border-l border-[rgba(14,14,14,0.18)]" : ""
                } ${
                  role === tab.id
                    ? "bg-[#0E0E0E] text-[#FFFFFF]"
                    : "bg-[#FFFFFF] text-[#787570] hover:text-[#0E0E0E]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="order-2 flex items-center gap-1.5 sm:gap-2 lg:order-3">
            <button
              onClick={() => setWhatsappOpen(true)}
              className="font-mono-sys border border-[#0E0E0E] bg-[#FFFFFF] px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#FFFFFF] cursor-pointer sm:px-3.5 sm:py-2 sm:text-[10px] sm:tracking-[0.16em]"
            >
              WHATSAPP BOT
            </button>
            <button
              onClick={resetDemo}
              className="font-mono-sys inline-flex items-center gap-1.5 border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] px-2.5 py-1.5 text-[9px] uppercase tracking-[0.12em] text-[#787570] transition-colors hover:border-[#0E0E0E] hover:text-[#0E0E0E] cursor-pointer sm:px-3 sm:py-2 sm:text-[10px] sm:tracking-[0.14em]"
              title="Reset sample tickets"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">RESET</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="font-mono-sys fixed bottom-5 right-5 z-50 border border-[#0E0E0E] bg-[#0E0E0E] px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-[#FFFFFF] shadow-lg">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-[1440px] border-x border-[rgba(14,14,14,0.14)]">
        {/* ================= ROLE 1: CITIZEN ================= */}
        {role === "CITIZEN" && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="border-b border-[rgba(14,14,14,0.14)] lg:col-span-7 lg:border-b-0 lg:border-r">
              <div className="border-b border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-6 lg:p-8">
                <div className="font-mono-sys mb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  <span className="text-[#0E0E0E]">01 // 1-CLICK DEMO PRESETS</span>
                  <span>CURANCE AI</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {SAMPLE_CASES.map((sc) => (
                    <button
                      key={sc.id}
                      disabled={analyzing}
                      onClick={() => {
                        setCitizenName(sc.citizenName);
                        setDescription(sc.description);
                        setSourceType("SAMPLE_CASE");
                        runGeminiAnalysis(sc.description, "SAMPLE_CASE");
                      }}
                      className="border border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] p-4 text-left transition-colors hover:border-[#0E0E0E] cursor-pointer disabled:opacity-50"
                    >
                      <div className="font-mono-sys text-[10px] font-medium uppercase tracking-[0.16em] text-[#B45309]">
                        {sc.badge}
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-[#0E0E0E] line-clamp-2">
                        {sc.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-6 lg:p-8 space-y-5 bg-[#FFFFFF]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.35em] text-[#787570]">
                      CITIZEN INTAKE
                    </p>
                    <h2 className="font-editorial mt-1 text-3xl font-light tracking-[-0.02em] text-[#0E0E0E]">
                      Submit Hazard Report
                    </h2>
                  </div>
                  <input
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    placeholder="Reporter name"
                    className="font-mono-sys w-48 border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0E0E0E] outline-none focus:border-[#0E0E0E]"
                  />
                </div>

                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the street hazard & MP Nagar / Bhopal landmark (or record voice)..."
                  className="w-full border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] p-4 text-sm text-[#0E0E0E] placeholder-[#787570] outline-none focus:border-[#0E0E0E]"
                />

                {cameraActive && (
                  <div className="border border-[#0E0E0E] bg-[#0E0E0E]">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="h-48 w-full object-cover"
                    />
                    <div className="flex justify-end gap-2 border-t border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-2.5">
                      <button
                        onClick={stopCamera}
                        className="font-mono-sys border border-[#0E0E0E] bg-[#FFFFFF] px-3 py-1.5 text-[10px] uppercase text-[#0E0E0E] cursor-pointer"
                      >
                        CANCEL
                      </button>
                      <button
                        onClick={captureSnapshot}
                        className="font-mono-sys bg-[#0E0E0E] px-3.5 py-1.5 text-[10px] font-medium uppercase text-[#FFFFFF] hover:bg-[#262626] cursor-pointer"
                      >
                        CAPTURE FRAME
                      </button>
                    </div>
                  </div>
                )}

                {imageDataUrl && !cameraActive && (
                  <div className="flex items-center justify-between border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-2.5">
                    <img
                      src={imageDataUrl}
                      alt="Captured hazard"
                      className="h-20 w-32 border border-[rgba(14,14,14,0.14)] object-cover"
                    />
                    <button
                      onClick={() => setImageDataUrl(undefined)}
                      className="font-mono-sys text-[10px] uppercase tracking-[0.14em] text-[#C81E1E] cursor-pointer"
                    >
                      REMOVE
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMicRecording}
                      className={`font-mono-sys inline-flex items-center gap-1.5 border px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                        recording
                          ? "border-[#C81E1E] bg-[#C81E1E] text-[#FFFFFF]"
                          : "border-[#0E0E0E] bg-[#FFFFFF] text-[#0E0E0E] hover:bg-[#F8F7F4]"
                      }`}
                    >
                      {recording ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          STOP ({recSeconds}s)
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" />
                          VOICE
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={cameraActive ? stopCamera : startCamera}
                      className="font-mono-sys inline-flex items-center gap-1.5 border border-[#0E0E0E] bg-[#FFFFFF] px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[#0E0E0E] hover:bg-[#F8F7F4] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      CAMERA
                    </button>

                    <label className="font-mono-sys inline-flex items-center gap-1.5 border border-[#0E0E0E] bg-[#FFFFFF] px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[#0E0E0E] hover:bg-[#F8F7F4] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      PHOTO
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => runGeminiAnalysis()}
                    className="font-mono-sys bg-[#0E0E0E] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] transition-colors hover:bg-[#262626] disabled:opacity-50 cursor-pointer"
                  >
                    {analyzing ? "ANALYZING..." : "ANALYZE WITH CURANCE AI →"}
                  </button>
                </div>
              </div>

              {chatReply && (
                <div className="mx-6 mb-6 border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-5 lg:mx-8">
                  <div className="font-mono-sys text-[10px] uppercase tracking-[0.18em] text-[#787570]">
                    CURANCE AI
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#0E0E0E]">{chatReply}</p>
                </div>
              )}

              {previewAnalysis && (
                <div className="mx-6 mb-8 border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] p-6 text-[#0E0E0E] lg:mx-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(14,14,14,0.14)] pb-3">
                    <span
                      className={`font-mono-sys inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] ${
                        previewAnalysis.analysis.priority === "P0_CRITICAL"
                          ? "border-[#C81E1E] bg-[#FFFFFF] text-[#C81E1E]"
                          : "border-[#0E0E0E] bg-[#FFFFFF] text-[#0E0E0E]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          previewAnalysis.analysis.priority === "P0_CRITICAL"
                            ? "bg-[#C81E1E]"
                            : "bg-[#0E0E0E]"
                        }`}
                      />
                      {previewAnalysis.analysis.priority.replace("_", " ")} · SCORE{" "}
                      {previewAnalysis.analysis.severityScore}/100
                    </span>
                    <span className="font-mono-sys text-[10px] font-medium uppercase tracking-[0.16em] text-[#787570]">
                      {DEPARTMENT_META[previewAnalysis.analysis.department].shortLabel}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-editorial text-3xl font-normal tracking-[-0.02em] text-[#0E0E0E]">
                      {previewAnalysis.analysis.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#787570]">
                      {previewAnalysis.analysis.verificationReason}
                    </p>
                  </div>

                  <div className="border border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] p-4 text-[#0E0E0E]">
                    <div className="font-mono-sys mb-2.5 text-[10px] uppercase tracking-[0.18em] text-[#C81E1E]">
                      IMMEDIATE SAFETY PROTOCOL
                    </div>
                    <ul className="space-y-1.5 text-sm">
                      {previewAnalysis.analysis.citizenImmediateAdvice.map(
                        (tip, i) => (
                          <li key={i} className="flex gap-2.5">
                            <span className="font-mono-sys text-xs text-[#787570]">
                              0{i + 1}
                            </span>
                            <span>{tip}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="font-mono-sys text-[11px] uppercase tracking-[0.14em] text-[#787570]">
                      {previewAnalysis.analysis.extractedLocationText} · EST{" "}
                      {previewAnalysis.analysis.estimatedFixMinutes} MIN
                    </div>
                    <button
                      onClick={submitAnalyzedTicket}
                      disabled={submitting}
                      className="font-mono-sys inline-flex items-center gap-2 bg-[#0E0E0E] px-5 py-3 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#262626] disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {submitting ? "DISPATCHING..." : "APPROVE & SUBMIT →"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#FFFFFF] p-6 lg:col-span-5 lg:p-8">
              <div className="border-b border-[rgba(14,14,14,0.14)] pb-4">
                <div className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  LIVE LEDGER // CLOSED-LOOP FEED
                </div>
                <h2 className="font-editorial mt-1.5 text-3xl font-light tracking-[-0.02em] text-[#0E0E0E]">
                  Citizen Tracker
                </h2>
              </div>

              <div className="divide-y divide-[rgba(14,14,14,0.14)] max-h-[600px] overflow-y-auto">
                {tickets.map((t) => {
                  const dept = DEPARTMENT_META[t.analysis.department];
                  const isResolved = t.status === "RESOLVED";
                  return (
                    <div key={t.id} className="py-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-sys text-[11px] font-medium text-[#0E0E0E]">
                          {t.id} // {dept.shortLabel.toUpperCase()}
                        </span>
                        <StatusBadge
                          status={t.status}
                          priority={t.analysis.priority}
                        />
                      </div>

                      <div className="text-sm font-medium text-[#0E0E0E]">
                        {t.analysis.title}
                      </div>

                      <div className="font-mono-sys text-[11px] uppercase text-[#787570]">
                        {t.analysis.extractedLocationText}
                        {t.assignedWorker ? ` · ${t.assignedWorker}` : ""}
                      </div>

                      {isResolved && (
                        <div className="mt-3 border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-4 text-[#0E0E0E] space-y-2.5">
                          <div className="font-mono-sys inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#15803D]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                            RESOLUTION CONFIRMED
                          </div>
                          <p className="text-xs leading-relaxed text-[#787570]">
                            {t.analysis.resolutionSharePrompt}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  onClick={() => submitRating(t.id, star)}
                                  className="cursor-pointer"
                                  title={`Rate ${star} stars`}
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      (t.citizenRating || 0) >= star
                                        ? "fill-[#0E0E0E] text-[#0E0E0E]"
                                        : "text-[#787570]/50"
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                            <button
                              onClick={() => {
                                navigator.clipboard?.writeText(window.location.origin);
                                showToast("CURANCE LINK COPIED.");
                              }}
                              className="font-mono-sys inline-flex items-center gap-1.5 bg-[#0E0E0E] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF] hover:bg-[#262626] cursor-pointer"
                            >
                              <Share2 className="h-3 w-3" />
                              SHARE CURANCE
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= ROLE 2: COORDINATOR ================= */}
        {role === "COORDINATOR" && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="border-b border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-6">
                <div className="font-mono-sys flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  <span className="text-[#0E0E0E]">02 // DEPARTMENT QUEUES</span>
                  <span>{filteredTickets.length} TICKETS</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setDeptFilter("ALL")}
                    className={`font-mono-sys border px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                      deptFilter === "ALL"
                        ? "border-[#0E0E0E] bg-[#0E0E0E] text-[#FFFFFF]"
                        : "border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] text-[#787570] hover:text-[#0E0E0E]"
                    }`}
                  >
                    ALL ({tickets.length})
                  </button>
                  {(Object.keys(DEPARTMENT_META) as Department[]).map((dept) => {
                    const count = tickets.filter(
                      (t) => t.analysis.department === dept
                    ).length;
                    return (
                      <button
                        key={dept}
                        onClick={() => setDeptFilter(dept)}
                        className={`font-mono-sys border px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                          deptFilter === dept
                            ? "border-[#0E0E0E] bg-[#0E0E0E] text-[#FFFFFF]"
                            : "border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] text-[#787570] hover:text-[#0E0E0E]"
                        }`}
                      >
                        {DEPARTMENT_META[dept].shortLabel.toUpperCase()} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-[rgba(14,14,14,0.14)] max-h-[580px] overflow-y-auto">
                {filteredTickets.map((t) => {
                  const dept = DEPARTMENT_META[t.analysis.department];
                  const isSelected = selectedTicket?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`p-5 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#F8F7F4] border-l-2 border-l-[#0E0E0E]"
                          : "bg-[#FFFFFF] hover:bg-[#F8F7F4]/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono-sys flex items-center gap-2 text-[11px] uppercase text-[#787570]">
                            <span className="font-medium text-[#0E0E0E]">{t.id}</span>
                            <span>/</span>
                            <span className="text-[#B45309]">{dept.shortLabel}</span>
                          </div>
                          <h3 className="mt-1.5 text-base font-medium text-[#0E0E0E]">
                            {t.analysis.title}
                          </h3>
                          <p className="font-mono-sys mt-1 text-[11px] uppercase text-[#787570]">
                            {t.analysis.extractedLocationText} · SEV{" "}
                            {t.analysis.severityScore}/100
                          </p>
                        </div>

                        <StatusBadge
                          status={t.status}
                          priority={t.analysis.priority}
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[rgba(14,14,14,0.1)] pt-3">
                        <span className="font-mono-sys text-[11px] uppercase text-[#787570]">
                          {t.assignedWorker || `DEPOT: ${dept.depotName}`}
                        </span>
                        {t.status === "OPEN" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              assignWorker(t.id);
                            }}
                            className="font-mono-sys bg-[#0E0E0E] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF] hover:bg-[#262626] cursor-pointer"
                          >
                            ASSIGN {dept.workerName.split(" (")[0].toUpperCase()}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 bg-[#FFFFFF] p-6 lg:col-span-7">
              <div className="font-mono-sys flex flex-wrap items-center justify-between gap-3 border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-5 py-3 text-[11px] uppercase tracking-[0.16em]">
                <span className="text-[#0E0E0E]">DISPATCH TELEMETRY // BHOPAL</span>
                <div className="flex items-center gap-5">
                  <span className="inline-flex items-center gap-1.5 text-[#C81E1E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C81E1E]" />
                    {openCount} OPEN
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" />
                    {activeCount} ACTIVE
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                    {closedCount} CLOSED
                  </span>
                </div>
              </div>

              <GodsEyeMap
                tall
                tickets={filteredTickets}
                selectedTicket={selectedTicket}
                onSelectTicket={(t) => setSelectedTicketId(t.id)}
              />
            </div>
          </div>
        )}

        {/* ================= ROLE 3: FIELD WORKER ================= */}
        {role === "WORKER" && (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="border-b border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-6">
                <div className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  03 // FIELD CREW DISPATCH
                </div>
                <h2 className="font-editorial mt-1.5 text-3xl font-light tracking-[-0.02em] text-[#0E0E0E]">
                  Assigned Work Orders
                </h2>
              </div>

              {workerTickets.length === 0 ? (
                <div className="font-mono-sys p-8 text-xs uppercase text-[#787570]">
                  NO ASSIGNED TICKETS. SWITCH TO 02 COORDINATOR TO ASSIGN CREWS.
                </div>
              ) : (
                <div className="divide-y divide-[rgba(14,14,14,0.14)]">
                  {workerTickets.map((t) => {
                    const isResolved = t.status === "RESOLVED";
                    const isSelected = selectedTicket?.id === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`p-6 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#F8F7F4] border-l-2 border-l-[#0E0E0E]"
                            : "bg-[#FFFFFF] hover:bg-[#F8F7F4]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-sys text-[11px] uppercase text-[#0E0E0E]">
                            {t.id} // {t.assignedWorker || "CREW"}
                          </span>
                          <StatusBadge
                            status={t.status}
                            priority={t.analysis.priority}
                          />
                        </div>

                        <h3 className="mt-2 text-base font-medium text-[#0E0E0E]">
                          {t.analysis.title}
                        </h3>
                        <p className="font-mono-sys mt-1 text-[11px] uppercase text-[#787570]">
                          {t.analysis.extractedLocationText}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {t.analysis.requiredGear.map((g, i) => (
                            <span
                              key={i}
                              className="font-mono-sys border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] px-2.5 py-1 text-[10px] uppercase text-[#0E0E0E]"
                            >
                              {g}
                            </span>
                          ))}
                        </div>

                        {!isResolved && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markResolved(t.id);
                            }}
                            className="font-mono-sys mt-5 w-full bg-[#0E0E0E] px-4 py-3.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] transition-colors hover:bg-[#262626] cursor-pointer"
                          >
                            MARK RESOLVED &amp; NOTIFY CITIZEN →
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-4 bg-[#FFFFFF] p-6 lg:col-span-7">
              <GodsEyeMap
                tickets={workerTickets.length > 0 ? workerTickets : tickets}
                selectedTicket={selectedTicket}
                onSelectTicket={(t) => setSelectedTicketId(t.id)}
                showRouteForSelected
              />

              {selectedTicket && (
                <div className="border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] p-6 text-[#0E0E0E]">
                  <div className="font-mono-sys flex items-center justify-between text-[11px] uppercase text-[#787570]">
                    <span className="font-medium text-[#0E0E0E]">
                      FIELD BRIEF // {selectedTicket.id}
                    </span>
                    <span>ETA {selectedTicket.analysis.estimatedFixMinutes} MIN</span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#0E0E0E]">
                    {selectedTicket.rawDescription}
                  </p>
                  <div className="font-mono-sys mt-3 text-[11px] uppercase text-[#787570]">
                    {DEPARTMENT_META[selectedTicket.analysis.department].depotName} →{" "}
                    <span className="font-medium text-[#0E0E0E]">
                      {selectedTicket.analysis.extractedLocationText}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <WhatsAppModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        onTicketCreated={(updatedList, created) => {
          setTickets(updatedList);
          setSelectedTicketId(created.id);
          showToast(
            `WHATSAPP ${created.id} → ${DEPARTMENT_META[
              created.analysis.department
            ].shortLabel.toUpperCase()}`
          );
        }}
      />
    </div>
  );
}

export default function UnifiedAppPage() {
  return (
    <Suspense
      fallback={
        <div className="font-mono-sys flex min-h-screen items-center justify-center bg-[#FFFFFF] text-xs uppercase text-[#787570]">
          LOADING CURANCE COMMAND...
        </div>
      }
    >
      <UnifiedAppInner />
    </Suspense>
  );
}
