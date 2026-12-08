"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Copy,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Upload,
} from "lucide-react";
import SiteNav from "@/components/SiteNav";
import { SAMPLE_CASES } from "@/lib/samples";
import {
  AssistantResponse,
  DEPARTMENT_META,
  GeminiAnalysis,
  IntakeSource,
} from "@/lib/types";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  imageUrl?: string;
}

const QUICK_PROMPTS = [
  "Hello Curance AI!",
  "How does Curance close the loop?",
  "Safety steps for a fallen power line?",
];

export default function CuranceAiAssistantPage() {
  const [input, setInput] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [sourceType, setSourceType] = useState<IntakeSource>("APP_CAMERA");
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      text: "Hello! I'm Curance AI — your conversational assistant and Bhopal civic first-responder. Type anything, tap Voice Record to speak directly into your mic, or attach a street photo.",
    },
  ]);

  const [activeIncident, setActiveIncident] = useState<{
    analysis: GeminiAnalysis;
    coordinates: [number, number];
    rawDescription: string;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, analyzing]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function compressToJpeg(img: HTMLImageElement | HTMLVideoElement, w: number, h: number) {
    const scale = Math.min(1, 1280 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.75);
  }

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
      setStatusMsg("Camera access unavailable—upload a photo or type your message.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  function captureFrame() {
    if (!videoRef.current) return;
    const data = compressToJpeg(
      videoRef.current,
      videoRef.current.videoWidth || 640,
      videoRef.current.videoHeight || 480
    );
    if (data) {
      setImageDataUrl(data);
      setSourceType("APP_CAMERA");
      stopCamera();
    }
  }

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const img = new Image();
        img.onload = () => {
          setImageDataUrl(
            compressToJpeg(img, img.width, img.height) || (reader.result as string)
          );
          setSourceType("APP_CAMERA");
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  }

  // Real browser MediaRecorder -> Gemini Audio multimodal (works in Chrome/Edge/Firefox on localhost!)
  async function toggleMicRecording() {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setStatusMsg("Audio recording not supported in this browser.");
      return;
    }

    try {
      setStatusMsg(null);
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
            sendAudioPayload(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = setInterval(() => {
        setRecSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setRecording(false);
      setStatusMsg("Microphone permission denied—allow mic access in browser settings.");
    }
  }

  async function sendAudioPayload(audioDataUrl: string) {
    setAnalyzing(true);
    setSubmittedId(null);
    setStatusMsg(null);
    setSourceType("APP_VOICE");

    const historySnapshot = messages.slice(-6);
    setMessages((prev) => [...prev, { role: "user", text: "🎤 [Voice message sent]" }]);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: input.trim(),
          audioDataUrl,
          history: historySnapshot,
        }),
      });
      const data = (await res.json()) as AssistantResponse & { error?: string };
      if (!res.ok) {
        setStatusMsg(data.error || "Voice processing failed.");
        return;
      }

      if (data.transcript) {
        setMessages((prev) => {
          const updated = [...prev];
          const lastUser = updated.length - 1;
          if (lastUser >= 0 && updated[lastUser].role === "user") {
            updated[lastUser] = {
              ...updated[lastUser],
              text: `🎤 "${data.transcript}"`,
            };
          }
          return [
            ...updated,
            { role: "assistant", text: data.assistantMessage },
          ];
        });
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: data.assistantMessage },
        ]);
      }

      if (data.responseType === "INCIDENT" && data.analysis) {
        setActiveIncident({
          analysis: data.analysis,
          coordinates: data.coordinates || [77.4326, 23.2335],
          rawDescription: data.transcript || data.analysis.title,
        });
      }
    } catch {
      setStatusMsg("Network error sending voice recording.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function sendMessage(overrideText?: string, overrideSource?: IntakeSource) {
    const text = (overrideText ?? input).trim();
    if ((!text && !imageDataUrl) || analyzing) {
      if (!analyzing) {
        setStatusMsg("Type a message, hold/tap Voice Record, or pick a prompt.");
      }
      return;
    }

    const currentImg = imageDataUrl;
    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [
      ...prev,
      { role: "user", text: text || "Camera frame attached", imageUrl: currentImg },
    ]);
    if (!overrideText) setInput("");
    setImageDataUrl(undefined);
    setAnalyzing(true);
    setSubmittedId(null);
    setStatusMsg(null);
    if (overrideSource) setSourceType(overrideSource);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: text,
          imageDataUrl: currentImg,
          history: historySnapshot,
        }),
      });
      const data = (await res.json()) as AssistantResponse & { error?: string };

      if (!res.ok) {
        setStatusMsg(data.error || "Curance AI request failed.");
        return;
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.assistantMessage },
      ]);

      if (data.responseType === "INCIDENT" && data.analysis) {
        setActiveIncident({
          analysis: data.analysis,
          coordinates: data.coordinates || [77.4326, 23.2335],
          rawDescription: text || data.analysis.title,
        });
      }
    } catch {
      setStatusMsg("Network error contacting Curance AI.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function dispatchTicket() {
    if (!activeIncident || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          source: sourceType,
          citizenName: "Curance AI User",
          rawDescription: activeIncident.rawDescription,
          coordinates: activeIncident.coordinates,
          analysis: activeIncident.analysis,
        }),
      });
      const data = (await res.json()) as { ticket?: { id: string } };
      if (res.ok && data.ticket) {
        setSubmittedId(data.ticket.id);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function resetConversation() {
    setMessages([
      {
        role: "assistant",
        text: "Hello! I'm Curance AI — ask me anything or describe a Bhopal street issue via text, voice, or camera.",
      },
    ]);
    setActiveIncident(null);
    setSubmittedId(null);
    setStatusMsg(null);
  }

  return (
    <div className="animate-page-in min-h-screen text-[#F4F1EA]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] px-5 py-8 lg:px-10">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono-sys flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#2DD4BF]">
              <span className="h-2 w-2 rounded-full bg-[#34D399]" />
              CURANCE AI // VOICE, CAMERA &amp; CHAT
            </div>
            <h1 className="font-display mt-2 text-4xl font-extrabold uppercase tracking-tight sm:text-5xl">
              CURANCE AI ASSISTANT.
            </h1>
          </div>

          <button
            onClick={resetConversation}
            className="font-mono-sys glass-panel inline-flex items-center gap-2 self-start rounded-xl px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#F4F1EA] transition-colors hover:border-[#F5C451] hover:text-[#F5C451] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            NEW CHAT
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 Cols: Glass Chat Workspace */}
          <div className="glass-panel flex flex-col justify-between overflow-hidden rounded-2xl lg:col-span-7">
            <div className="border-b border-white/[0.1] p-5">
              <div className="mb-3 flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    disabled={analyzing}
                    onClick={() => sendMessage(q)}
                    className="rounded-lg border border-white/[0.14] bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#F4F1EA] transition-colors hover:border-[#F5C451] hover:text-[#F5C451] cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                {SAMPLE_CASES.map((sc) => (
                  <button
                    key={sc.id}
                    disabled={analyzing}
                    onClick={() => sendMessage(sc.description, "SAMPLE_CASE")}
                    className="rounded-xl border border-white/[0.12] bg-[#081116]/60 p-3 text-left transition-colors hover:border-[#F5C451] cursor-pointer disabled:opacity-50"
                  >
                    <div className="font-mono-sys text-[11px] font-bold uppercase tracking-[0.1em] text-[#F5C451]">
                      {sc.badge}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#F4F1EA] leading-snug">
                      {sc.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex h-[380px] flex-col gap-4 overflow-y-auto p-5">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`group relative max-w-[88%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "self-end bg-[#F5C451] font-medium text-[#081116]"
                      : "self-start border border-white/[0.12] bg-white/[0.06] text-[#F4F1EA]"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="mb-1.5 flex items-center justify-between gap-4">
                      <span className="font-mono-sys inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#2DD4BF]">
                        <Sparkles className="h-3 w-3" />
                        CURANCE AI
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(m.text);
                          setCopiedIdx(idx);
                          setTimeout(() => setCopiedIdx(null), 1500);
                        }}
                        className="text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[#F4F1EA] cursor-pointer"
                        title="Copy reply"
                      >
                        {copiedIdx === idx ? (
                          <Check className="h-3.5 w-3.5 text-[#34D399]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}

                  {m.imageUrl && (
                    <img
                      src={m.imageUrl}
                      alt="Attached hazard"
                      className="mb-2.5 h-32 w-48 rounded-lg object-cover"
                    />
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              ))}

              {analyzing && (
                <div className="font-mono-sys self-start rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-4 py-2.5 text-xs uppercase tracking-[0.12em] text-[#2DD4BF]">
                  CURANCE AI IS THINKING...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {cameraActive && (
              <div className="border-t border-white/[0.1] bg-black">
                <video ref={videoRef} autoPlay playsInline className="h-48 w-full object-cover" />
                <div className="flex justify-end gap-2 bg-[#081116] p-3">
                  <button
                    onClick={stopCamera}
                    className="font-mono-sys rounded-lg border border-white/[0.2] px-3.5 py-1.5 text-xs uppercase text-[#F4F1EA] cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    onClick={captureFrame}
                    className="font-mono-sys rounded-lg bg-[#F5C451] px-4 py-1.5 text-xs font-bold uppercase text-[#081116] cursor-pointer"
                  >
                    CAPTURE FRAME
                  </button>
                </div>
              </div>
            )}

            {imageDataUrl && !cameraActive && (
              <div className="flex items-center justify-between border-t border-white/[0.1] bg-white/[0.04] px-5 py-2.5">
                <div className="flex items-center gap-3">
                  <img src={imageDataUrl} alt="Preview" className="h-12 w-16 rounded-lg object-cover" />
                  <span className="font-mono-sys text-xs uppercase text-[#F4F1EA]">
                    PHOTO ATTACHED
                  </span>
                </div>
                <button
                  onClick={() => setImageDataUrl(undefined)}
                  className="font-mono-sys text-xs uppercase text-[#FB7185] cursor-pointer"
                >
                  REMOVE
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="border-t border-white/[0.1] bg-[#081116]/60 p-4 space-y-3"
            >
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.16] bg-[#081116]/80 p-1.5">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Curance AI anything, or describe a street hazard..."
                  className="flex-1 bg-transparent px-3 py-2 text-sm text-[#F4F1EA] placeholder-[#94A3B8] outline-none"
                />
                <button
                  type="submit"
                  disabled={analyzing}
                  className="font-mono-sys inline-flex items-center gap-2 rounded-lg bg-[#F5C451] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#081116] transition-colors hover:bg-[#2DD4BF] disabled:opacity-50 cursor-pointer"
                >
                  SEND <Send className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMicRecording}
                  className={`font-mono-sys inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                    recording
                      ? "border-[#FB7185] bg-[#FB7185] font-bold text-[#081116]"
                      : "border-white/[0.16] bg-white/[0.05] text-[#F4F1EA] hover:border-[#F5C451]"
                  }`}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      STOP &amp; SEND ({recSeconds}s)
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-[#F5C451]" />
                      RECORD VOICE
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={cameraActive ? stopCamera : startCamera}
                  className="font-mono-sys inline-flex items-center gap-2 rounded-lg border border-white/[0.16] bg-white/[0.05] px-3.5 py-2 text-xs uppercase tracking-[0.1em] text-[#F4F1EA] hover:border-[#2DD4BF] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-[#2DD4BF]" />
                  LIVE CAMERA
                </button>

                <label className="font-mono-sys inline-flex items-center gap-2 rounded-lg border border-white/[0.16] bg-white/[0.05] px-3.5 py-2 text-xs uppercase tracking-[0.1em] text-[#F4F1EA] hover:border-[#2DD4BF] cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-[#2DD4BF]" />
                  UPLOAD PHOTO
                  <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
                </label>
              </div>

              {statusMsg && (
                <p className="text-xs font-medium text-[#FB7185]">{statusMsg}</p>
              )}
            </form>
          </div>

          {/* Right 5 Cols: High-Contrast Ivory Triage Panel */}
          <div className="rounded-2xl border border-white/15 bg-[#F4F1EA] p-6 text-[#081116] shadow-xl lg:col-span-5 lg:p-8">
            {!activeIncident ? (
              <div className="flex h-full min-h-[360px] flex-col justify-between rounded-xl border border-[#081116]/15 bg-white p-7">
                <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
                  DISPATCH PANEL // STANDBY
                </div>
                <div className="my-8">
                  <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#081116]">
                    READY FOR CHAT OR TRIAGE.
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                    Chat naturally with Curance AI on the left, record a voice
                    note with your microphone, or report a street hazard to
                    generate department routing and safety guidance here.
                  </p>
                </div>
                <div className="font-mono-sys border-t border-[#081116]/15 pt-4 text-xs font-bold uppercase tracking-[0.12em] text-[#475569]">
                  CURANCE AI // BHOPAL MUNICIPAL NODE
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#081116]/15 pb-4">
                  <span className="font-mono-sys rounded-lg bg-[#081116] px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#F5C451]">
                    {activeIncident.analysis.priority.replace("_", " ")} · SCORE{" "}
                    {activeIncident.analysis.severityScore}/100
                  </span>
                  <span className="font-mono-sys text-xs font-bold uppercase text-[#0F766E]">
                    CURANCE AI
                  </span>
                </div>

                <div>
                  <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.12em] text-[#475569]">
                    ROUTE → {DEPARTMENT_META[activeIncident.analysis.department].label}
                  </div>
                  <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#081116]">
                    {activeIncident.analysis.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                    {activeIncident.analysis.verificationReason}
                  </p>
                </div>

                <div className="rounded-xl bg-[#0B171D] p-5 text-[#F4F1EA]">
                  <div className="font-mono-sys mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F5C451]">
                    IMMEDIATE CITIZEN SAFETY PROTOCOL
                  </div>
                  <ul className="space-y-2 text-sm leading-relaxed">
                    {activeIncident.analysis.citizenImmediateAdvice.map((tip, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="font-mono-sys font-bold text-[#2DD4BF]">
                          0{i + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="font-mono-sys flex flex-wrap justify-between gap-2 border-y border-[#081116]/15 py-3 text-xs font-bold uppercase text-[#1E293B]">
                  <span>LOC: {activeIncident.analysis.extractedLocationText}</span>
                  <span>ETA: {activeIncident.analysis.estimatedFixMinutes} MIN</span>
                </div>

                {submittedId ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0B171D] p-4 text-[#F4F1EA]">
                    <span className="font-mono-sys inline-flex items-center gap-2 text-xs font-bold uppercase text-[#34D399]">
                      <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                      DISPATCHED // {submittedId}
                    </span>
                    <Link
                      href="/app"
                      className="font-mono-sys rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-bold uppercase text-[#081116]"
                    >
                      OPEN 3D MAP →
                    </Link>
                  </div>
                ) : (
                  <button
                    onClick={dispatchTicket}
                    disabled={submitting}
                    className="font-mono-sys w-full rounded-xl bg-[#081116] px-5 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA] transition-colors hover:bg-[#0F766E] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? "DISPATCHING..."
                      : "APPROVE & DISPATCH TO MUNICIPAL QUEUE →"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
