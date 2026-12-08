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

const CivicPulsePrism = dynamic(() => import("@/components/CivicPulsePrism"), {
  ssr: false,
  loading: () => (
    <div className="glass-panel font-mono-sys flex h-[230px] items-center justify-center rounded-2xl text-xs uppercase text-[#94A3B8]">
      INITIALIZING HORIZON RADAR...
    </div>
  ),
});

const GodsEyeMap = dynamic(() => import("@/components/GodsEyeMap"), {
  ssr: false,
  loading: () => (
    <div className="glass-panel font-mono-sys flex h-[390px] items-center justify-center rounded-2xl text-xs uppercase text-[#94A3B8]">
      LOADING 3D BHOPAL &amp; MP NAGAR...
    </div>
  ),
});

type Role = "CITIZEN" | "COORDINATOR" | "WORKER";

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

  return (
    <div className="animate-page-in min-h-screen text-[#F4F1EA]">
      <header className="sticky top-0 z-40 h-16 w-full border-b border-white/[0.1] bg-[#081116]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              prefetch={true}
              className="font-mono-sys text-xs uppercase tracking-[0.12em] text-[#94A3B8] hover:text-[#F5C451]"
            >
              ← EXIT
            </Link>
            <div className="font-display flex items-center gap-2 text-base font-extrabold tracking-tight text-[#F4F1EA]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F5C451]" />
              CURANCE
              <span className="font-mono-sys hidden sm:inline text-xs font-normal uppercase tracking-[0.12em] text-[#94A3B8]">
                // COMMAND
              </span>
            </div>
          </div>

          <div className="flex items-center rounded-xl border border-white/[0.14] bg-white/[0.04] p-1">
            {(
              [
                { id: "CITIZEN", label: "01 CITIZEN" },
                { id: "COORDINATOR", label: "02 COORDINATOR" },
                { id: "WORKER", label: "03 WORKER" },
              ] as Array<{ id: Role; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRole(tab.id)}
                className={`font-mono-sys rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.1em] transition-all cursor-pointer ${
                  role === tab.id
                    ? "bg-[#F5C451] text-[#081116]"
                    : "text-[#CBD5E1] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setWhatsappOpen(true)}
              className="font-mono-sys rounded-lg border border-white/[0.16] bg-white/[0.05] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.1em] text-[#F4F1EA] hover:border-[#2DD4BF] hover:text-[#2DD4BF] cursor-pointer"
            >
              WHATSAPP BOT
            </button>
            <button
              onClick={resetDemo}
              className="font-mono-sys inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] px-3 py-2 text-xs uppercase text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
              title="Reset sample tickets"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">RESET</span>
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="glass-panel font-mono-sys fixed bottom-5 right-5 z-50 rounded-xl border-[#F5C451]/60 px-4 py-3 text-xs uppercase tracking-[0.12em] text-[#F5C451]">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
        {/* ================= ROLE 1: CITIZEN ================= */}
        {role === "CITIZEN" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="glass-panel rounded-2xl p-6">
                <div className="font-mono-sys mb-3 flex items-center justify-between text-xs uppercase tracking-[0.14em] text-[#94A3B8]">
                  <span className="text-[#F5C451]">01 // 1-CLICK DEMO PRESETS</span>
                  <span>CURANCE AI</span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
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
                      className="rounded-xl border border-white/[0.12] bg-[#081116]/60 p-3.5 text-left transition-colors hover:border-[#F5C451] cursor-pointer disabled:opacity-50"
                    >
                      <div className="font-mono-sys text-[11px] font-bold uppercase text-[#F5C451]">
                        {sc.badge}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-[#F4F1EA] line-clamp-2">
                        {sc.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
                    SUBMIT HAZARD REPORT
                  </h2>
                  <input
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    placeholder="Reporter name"
                    className="font-mono-sys w-48 rounded-lg border border-white/[0.16] bg-[#081116]/70 px-3 py-1.5 text-xs text-[#F4F1EA] outline-none focus:border-[#F5C451]"
                  />
                </div>

                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the street hazard & MP Nagar / Bhopal landmark (or record voice)..."
                  className="w-full rounded-xl border border-white/[0.16] bg-[#081116]/70 p-4 text-sm text-[#F4F1EA] placeholder-[#94A3B8] outline-none focus:border-[#F5C451]"
                />

                {cameraActive && (
                  <div className="overflow-hidden rounded-xl border border-[#F5C451] bg-black">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="h-48 w-full object-cover"
                    />
                    <div className="flex justify-end gap-2 bg-[#081116] p-2.5">
                      <button
                        onClick={stopCamera}
                        className="font-mono-sys rounded-lg border border-white/[0.2] px-3 py-1.5 text-xs uppercase text-[#F4F1EA] cursor-pointer"
                      >
                        CANCEL
                      </button>
                      <button
                        onClick={captureSnapshot}
                        className="font-mono-sys rounded-lg bg-[#F5C451] px-3.5 py-1.5 text-xs font-bold uppercase text-[#081116] cursor-pointer"
                      >
                        CAPTURE FRAME
                      </button>
                    </div>
                  </div>
                )}

                {imageDataUrl && !cameraActive && (
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.14] bg-[#081116]/70 p-2.5">
                    <img
                      src={imageDataUrl}
                      alt="Captured hazard"
                      className="h-20 w-32 rounded-lg object-cover"
                    />
                    <button
                      onClick={() => setImageDataUrl(undefined)}
                      className="font-mono-sys text-xs uppercase text-[#FB7185] cursor-pointer"
                    >
                      REMOVE
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleMicRecording}
                      className={`font-mono-sys inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs uppercase tracking-[0.1em] cursor-pointer ${
                        recording
                          ? "border-[#FB7185] bg-[#FB7185] font-bold text-[#081116]"
                          : "border-white/[0.16] bg-white/[0.05] text-[#F4F1EA] hover:border-[#F5C451]"
                      }`}
                    >
                      {recording ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          STOP ({recSeconds}s)
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-[#F5C451]" />
                          VOICE
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={cameraActive ? stopCamera : startCamera}
                      className="font-mono-sys inline-flex items-center gap-1.5 rounded-lg border border-white/[0.16] bg-white/[0.05] px-3.5 py-2 text-xs uppercase tracking-[0.1em] text-[#F4F1EA] hover:border-[#2DD4BF] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#2DD4BF]" />
                      CAMERA
                    </button>

                    <label className="font-mono-sys inline-flex items-center gap-1.5 rounded-lg border border-white/[0.16] bg-white/[0.05] px-3.5 py-2 text-xs uppercase tracking-[0.1em] text-[#F4F1EA] hover:border-[#2DD4BF] cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-[#2DD4BF]" />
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
                    className="font-mono-sys rounded-xl bg-[#F5C451] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#081116] transition-colors hover:bg-[#2DD4BF] disabled:opacity-50 cursor-pointer"
                  >
                    {analyzing ? "ANALYZING..." : "ANALYZE WITH CURANCE AI →"}
                  </button>
                </div>
              </div>

              {chatReply && (
                <div className="glass-panel rounded-2xl p-5">
                  <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.14em] text-[#2DD4BF]">
                    CURANCE AI
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#F4F1EA]">{chatReply}</p>
                </div>
              )}

              {previewAnalysis && (
                <div className="rounded-2xl border border-white/15 bg-[#F4F1EA] p-6 text-[#081116] shadow-xl space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#081116]/15 pb-3">
                    <span className="font-mono-sys rounded-lg bg-[#081116] px-3 py-1 text-xs font-bold uppercase text-[#F5C451]">
                      {previewAnalysis.analysis.priority.replace("_", " ")} · SCORE{" "}
                      {previewAnalysis.analysis.severityScore}/100
                    </span>
                    <span className="font-mono-sys text-xs font-bold uppercase text-[#0F766E]">
                      {DEPARTMENT_META[previewAnalysis.analysis.department].shortLabel}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-2xl font-extrabold tracking-tight">
                      {previewAnalysis.analysis.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#334155]">
                      {previewAnalysis.analysis.verificationReason}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#0B171D] p-4 text-[#F4F1EA]">
                    <div className="font-mono-sys mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#F5C451]">
                      IMMEDIATE SAFETY PROTOCOL
                    </div>
                    <ul className="space-y-1.5 text-sm">
                      {previewAnalysis.analysis.citizenImmediateAdvice.map((tip, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono-sys text-[#2DD4BF]">0{i + 1}</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="font-mono-sys text-xs font-bold uppercase text-[#1E293B]">
                      {previewAnalysis.analysis.extractedLocationText} · EST{" "}
                      {previewAnalysis.analysis.estimatedFixMinutes} MIN
                    </div>
                    <button
                      onClick={submitAnalyzedTicket}
                      disabled={submitting}
                      className="font-mono-sys inline-flex items-center gap-2 rounded-xl bg-[#081116] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#F4F1EA] hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {submitting ? "DISPATCHING..." : "APPROVE & SUBMIT →"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
              <div className="border-b border-white/[0.1] pb-4">
                <div className="font-mono-sys text-xs uppercase tracking-[0.14em] text-[#2DD4BF]">
                  LIVE LEDGER // CLOSED-LOOP FEED
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-extrabold tracking-tight">
                  CITIZEN TRACKER
                </h2>
              </div>

              <div className="divide-y divide-white/[0.1] max-h-[600px] overflow-y-auto">
                {tickets.map((t) => {
                  const dept = DEPARTMENT_META[t.analysis.department];
                  const isResolved = t.status === "RESOLVED";
                  return (
                    <div key={t.id} className="py-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-sys text-xs font-bold text-[#F4F1EA]">
                          {t.id} // {dept.shortLabel.toUpperCase()}
                        </span>
                        <span
                          className={`font-mono-sys inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            isResolved
                              ? "border border-[#34D399]/40 bg-[#34D399]/15 text-[#34D399]"
                              : t.status === "ASSIGNED"
                              ? "bg-[#F5C451]/15 text-[#F5C451]"
                              : "bg-[#FB7185]/20 text-[#FB7185]"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-[#F4F1EA]">
                        {t.analysis.title}
                      </div>

                      <div className="font-mono-sys text-xs text-[#94A3B8]">
                        {t.analysis.extractedLocationText}
                        {t.assignedWorker ? ` · ${t.assignedWorker}` : ""}
                      </div>

                      {isResolved && (
                        <div className="mt-3 rounded-xl bg-[#F4F1EA] p-4 text-[#081116] space-y-2.5">
                          <div className="font-mono-sys text-xs font-bold uppercase text-[#0F766E]">
                            ✓ RESOLUTION CONFIRMED
                          </div>
                          <p className="text-xs leading-relaxed text-[#334155]">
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
                                        ? "fill-[#F5C451] text-[#F5C451]"
                                        : "text-[#94A3B8]"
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
                              className="font-mono-sys inline-flex items-center gap-1.5 rounded-lg bg-[#081116] px-3.5 py-1.5 text-xs font-bold uppercase text-[#F4F1EA] hover:bg-[#0F766E] cursor-pointer"
                            >
                              <Share2 className="h-3.5 w-3.5" />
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
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-panel flex flex-col overflow-hidden rounded-2xl lg:col-span-5">
              <div className="border-b border-white/[0.1] p-5">
                <div className="font-mono-sys flex items-center justify-between text-xs uppercase tracking-[0.14em] text-[#94A3B8]">
                  <span className="text-[#F5C451]">02 // DEPARTMENT QUEUES</span>
                  <span>{filteredTickets.length} TICKETS</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setDeptFilter("ALL")}
                    className={`font-mono-sys rounded-lg border px-3 py-1.5 text-xs uppercase cursor-pointer ${
                      deptFilter === "ALL"
                        ? "border-[#F5C451] bg-[#F5C451] font-bold text-[#081116]"
                        : "border-white/[0.14] text-[#CBD5E1] hover:text-white"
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
                        className={`font-mono-sys rounded-lg border px-3 py-1.5 text-xs uppercase cursor-pointer ${
                          deptFilter === dept
                            ? "border-[#F5C451] bg-[#F5C451] font-bold text-[#081116]"
                            : "border-white/[0.14] text-[#CBD5E1] hover:text-white"
                        }`}
                      >
                        {DEPARTMENT_META[dept].shortLabel.toUpperCase()} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-white/[0.1] max-h-[580px] overflow-y-auto">
                {filteredTickets.map((t) => {
                  const dept = DEPARTMENT_META[t.analysis.department];
                  const isSelected = selectedTicket?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`p-5 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-white/[0.08] border-l-4 border-l-[#F5C451]"
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono-sys flex items-center gap-2 text-xs uppercase text-[#94A3B8]">
                            <span className="font-bold text-[#F4F1EA]">{t.id}</span>
                            <span>/</span>
                            <span className="text-[#F5C451]">{dept.shortLabel}</span>
                          </div>
                          <h3 className="mt-1.5 text-base font-bold text-[#F4F1EA]">
                            {t.analysis.title}
                          </h3>
                          <p className="font-mono-sys mt-1 text-xs text-[#94A3B8]">
                            {t.analysis.extractedLocationText} · SEV{" "}
                            {t.analysis.severityScore}/100
                          </p>
                        </div>

                        <span
                          className={`font-mono-sys rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            t.status === "RESOLVED"
                              ? "bg-[#34D399]/15 text-[#34D399]"
                              : t.status === "ASSIGNED"
                              ? "bg-[#F5C451]/15 text-[#F5C451]"
                              : "bg-[#FB7185]/20 text-[#FB7185]"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                        <span className="font-mono-sys text-xs text-[#CBD5E1]">
                          {t.assignedWorker || `Depot: ${dept.depotName}`}
                        </span>
                        {t.status === "OPEN" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              assignWorker(t.id);
                            }}
                            className="font-mono-sys rounded-lg bg-[#F5C451] px-3.5 py-1.5 text-xs font-bold uppercase text-[#081116] hover:bg-[#2DD4BF] cursor-pointer"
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

            <div className="space-y-5 lg:col-span-7">
              <CivicPulsePrism tickets={tickets} selectedDepartment={deptFilter} />
              <GodsEyeMap
                tickets={filteredTickets}
                selectedTicket={selectedTicket}
                onSelectTicket={(t) => setSelectedTicketId(t.id)}
              />
            </div>
          </div>
        )}

        {/* ================= ROLE 3: FIELD WORKER ================= */}
        {role === "WORKER" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-panel flex flex-col overflow-hidden rounded-2xl lg:col-span-5">
              <div className="border-b border-white/[0.1] p-6">
                <div className="font-mono-sys text-xs uppercase tracking-[0.14em] text-[#F5C451]">
                  03 // FIELD CREW DISPATCH
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-extrabold uppercase tracking-tight">
                  ASSIGNED WORK ORDERS
                </h2>
              </div>

              {workerTickets.length === 0 ? (
                <div className="font-mono-sys p-8 text-xs uppercase text-[#94A3B8]">
                  NO ASSIGNED TICKETS. SWITCH TO 02 COORDINATOR TO ASSIGN CREWS.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.1]">
                  {workerTickets.map((t) => {
                    const isResolved = t.status === "RESOLVED";
                    const isSelected = selectedTicket?.id === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`p-6 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-white/[0.08] border-l-4 border-l-[#F5C451]"
                            : "hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-sys text-xs font-bold uppercase text-[#F4F1EA]">
                            {t.id} // {t.assignedWorker || "CREW"}
                          </span>
                          <span
                            className={`font-mono-sys rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              isResolved
                                ? "bg-[#34D399]/15 text-[#34D399]"
                                : "bg-[#F5C451]/15 text-[#F5C451]"
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>

                        <h3 className="mt-2 text-base font-bold text-[#F4F1EA]">
                          {t.analysis.title}
                        </h3>
                        <p className="font-mono-sys mt-1 text-xs text-[#94A3B8]">
                          {t.analysis.extractedLocationText}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {t.analysis.requiredGear.map((g, i) => (
                            <span
                              key={i}
                              className="font-mono-sys rounded-md border border-white/[0.16] bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#E2E8F0]"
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
                            className="font-mono-sys mt-5 w-full rounded-xl bg-[#F5C451] px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#081116] transition-colors hover:bg-[#2DD4BF] cursor-pointer"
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

            <div className="space-y-5 lg:col-span-7">
              <GodsEyeMap
                tickets={workerTickets.length > 0 ? workerTickets : tickets}
                selectedTicket={selectedTicket}
                onSelectTicket={(t) => setSelectedTicketId(t.id)}
                showRouteForSelected
              />

              {selectedTicket && (
                <div className="rounded-2xl border border-white/15 bg-[#F4F1EA] p-6 text-[#081116]">
                  <div className="font-mono-sys flex items-center justify-between text-xs font-bold uppercase text-[#0F766E]">
                    <span>FIELD BRIEF // {selectedTicket.id}</span>
                    <span>ETA {selectedTicket.analysis.estimatedFixMinutes} MIN</span>
                  </div>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#081116]">
                    {selectedTicket.rawDescription}
                  </p>
                  <div className="font-mono-sys mt-3 text-xs font-bold uppercase text-[#334155]">
                    {DEPARTMENT_META[selectedTicket.analysis.department].depotName} →{" "}
                    <span className="text-[#081116]">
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
        <div className="font-mono-sys flex min-h-screen items-center justify-center bg-[#081116] text-xs uppercase text-[#94A3B8]">
          LOADING CURANCE COMMAND...
        </div>
      }
    >
      <UnifiedAppInner />
    </Suspense>
  );
}
