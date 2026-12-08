"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import SiteNav from "@/components/SiteNav";
import { SAMPLE_CASES } from "@/lib/samples";
import { CivicTicket, DEPARTMENT_META } from "@/lib/types";

interface ChatBubble {
  sender: "citizen" | "bot";
  text: string;
}

const CONTRACT_ROWS = [
  {
    idx: "01",
    label: "Webhook Ingestion",
    detail: "POST /api/whatsapp handles both TwiML and interactive JSON payloads.",
  },
  {
    idx: "02",
    label: "Media Ingestion",
    detail: "Basic-auth MediaUrl0 photo attachments scored immediately via Gemini.",
  },
  {
    idx: "03",
    label: "Live Queue Sync",
    detail: "Tickets stream directly to the /app 3D Bhopal coordinator console.",
  },
];

export default function WhatsAppBotPage() {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [lastTicket, setLastTicket] = useState<CivicTicket | null>(null);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      sender: "bot",
      text: "CURANCE WHATSAPP GATEWAY ONLINE. Send any civic hazard + MP Nagar / Bhopal location (or select a preset below) to trigger live Curance AI triage.",
    },
  ]);

  async function sendToBot(text: string) {
    if (!text.trim() || sending) return;
    setSending(true);
    setMessages((prev) => [...prev, { sender: "citizen", text }]);
    setInput("");

    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          citizenName: "WhatsApp Citizen",
          from: "+91 98260 11223",
        }),
      });
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        replyText?: string;
      };
      if (res.ok && data.ticket && data.replyText) {
        setLastTicket(data.ticket);
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: data.replyText as string },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: "ERROR: Could not process message." },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "ERROR: Network failure contacting /api/whatsapp." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0E0E0E]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] border-x border-[rgba(14,14,14,0.14)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-14">
            <div className="space-y-6">
              <div className="text-[10px] font-medium uppercase tracking-[0.35em] text-[#787570]">
                02 // TWILIO WHATSAPP SANDBOX
              </div>
              <h1 className="font-editorial text-5xl font-light tracking-[-0.02em] leading-[0.94] text-[#0E0E0E] sm:text-6xl">
                Zero-Install WhatsApp Intake.
              </h1>
              <p className="text-sm leading-relaxed text-[#787570]">
                Citizens report directly over WhatsApp. The{" "}
                <span className="font-mono-sys text-xs text-[#0E0E0E]">/api/whatsapp</span>{" "}
                webhook ingests text and <span className="font-mono-sys text-xs text-[#0E0E0E]">MediaUrl0</span>{" "}
                photos, verifies severity with Gemini AI, writes to Supabase, and
                returns immediate safety advice via TwiML.
              </p>

              <div className="divide-y divide-[rgba(14,14,14,0.14)] border-y border-[rgba(14,14,14,0.14)]">
                {CONTRACT_ROWS.map((row) => (
                  <div key={row.idx} className="flex items-baseline gap-5 py-4">
                    <span className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                      {row.idx}
                    </span>
                    <div>
                      <div className="text-xs font-medium uppercase tracking-[0.14em] text-[#0E0E0E]">
                        {row.label}
                      </div>
                      <p className="mt-1 text-xs text-[#787570]">{row.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {lastTicket && (
              <div className="mt-8 border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] p-6 text-[#0E0E0E]">
                <div className="font-mono-sys inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#15803D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                  TICKET CREATED // {lastTicket.id}
                </div>
                <div className="font-editorial mt-2 text-2xl font-normal text-[#0E0E0E]">
                  {lastTicket.analysis.title}
                </div>
                <div className="font-mono-sys mt-1 text-[11px] uppercase text-[#787570]">
                  {DEPARTMENT_META[lastTicket.analysis.department].label}
                </div>
                <Link
                  href="/app"
                  className="font-mono-sys mt-4 inline-block bg-[#0E0E0E] px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#262626]"
                >
                  VIEW ON 3D MAP →
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between bg-[#F8F7F4] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[rgba(14,14,14,0.14)] bg-[#FFFFFF] px-6 py-4">
              <div className="font-mono-sys text-[11px] uppercase tracking-[0.18em] text-[#0E0E0E]">
                CURANCE BOT // LIVE SIMULATOR
              </div>
              <span className="font-mono-sys inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                ONLINE
              </span>
            </div>

            <div className="flex h-[400px] flex-col gap-3 overflow-y-auto bg-[#FFFFFF] p-6">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap border px-4 py-3 text-xs leading-relaxed ${
                    m.sender === "citizen"
                      ? "self-end border-[#0E0E0E] bg-[#0E0E0E] text-[#FFFFFF]"
                      : "self-start border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] text-[#0E0E0E]"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {sending && (
                <div className="font-mono-sys self-start border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-4 py-2.5 text-[11px] uppercase text-[#B45309]">
                  TRIAGING VIA CURANCE AI...
                </div>
              )}
            </div>

            <div>
              <div className="border-t border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-6 py-4">
                <div className="font-mono-sys mb-2.5 text-[10px] uppercase tracking-[0.18em] text-[#787570]">
                  1-CLICK SAMPLE WHATSAPP PAYLOADS
                </div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_CASES.map((s) => (
                    <button
                      key={s.id}
                      disabled={sending}
                      onClick={() => sendToBot(s.whatsappText)}
                      className="font-mono-sys border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#FFFFFF] disabled:opacity-50 cursor-pointer"
                    >
                      {s.badge}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendToBot(input);
                }}
                className="flex items-center border-t border-[rgba(14,14,14,0.14)] bg-[#FFFFFF]"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a WhatsApp civic report (e.g. 'Broken pole in MP Nagar Zone 2')..."
                  className="flex-1 bg-[#FFFFFF] px-6 py-4 text-xs text-[#0E0E0E] placeholder-[#787570] outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="font-mono-sys inline-flex items-center gap-2 border-l border-[rgba(14,14,14,0.14)] bg-[#0E0E0E] px-6 py-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#FFFFFF] hover:bg-[#262626] disabled:opacity-40 cursor-pointer"
                >
                  SEND <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
