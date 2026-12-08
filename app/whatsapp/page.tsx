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

export default function WhatsAppBotPage() {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [lastTicket, setLastTicket] = useState<CivicTicket | null>(null);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      sender: "bot",
      text: "CURANCE WHATSAPP GATEWAY ONLINE. Send any civic hazard + MP Nagar / Bhopal location (or tap a preset below) to trigger live Curance AI triage.",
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
    <div className="animate-page-in min-h-screen text-[#F4F1EA]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] px-5 py-10 lg:px-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl bg-[#F4F1EA] p-8 text-[#081116] lg:col-span-5 lg:p-10">
            <div className="space-y-5">
              <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.14em] text-[#0F766E]">
                02 // TWILIO WHATSAPP SANDBOX
              </div>
              <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight leading-[0.94] sm:text-5xl">
                ZERO-INSTALL WHATSAPP INTAKE.
              </h1>
              <p className="text-sm leading-relaxed text-[#334155]">
                Citizens report directly over WhatsApp. The `/api/whatsapp`
                webhook ingests text and `MediaUrl0` photos, verifies severity
                with Curance AI, writes to Supabase, and returns safety steps via
                TwiML.
              </p>

              <div className="border-t border-[#081116]/15 pt-5">
                <div className="font-mono-sys mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#475569]">
                  ENDPOINT CONTRACT
                </div>
                <ul className="font-mono-sys space-y-2 text-xs text-[#081116]">
                  <li>→ POST /api/whatsapp (TwiML + JSON)</li>
                  <li>→ BASIC AUTH MEDIAURL0 INGESTION</li>
                  <li>→ LIVE SYNC TO /APP COORDINATOR QUEUE</li>
                </ul>
              </div>
            </div>

            {lastTicket && (
              <div className="mt-8 rounded-xl bg-[#0B171D] p-5 text-[#F4F1EA]">
                <div className="font-mono-sys text-xs font-bold uppercase text-[#34D399]">
                  TICKET CREATED // {lastTicket.id}
                </div>
                <div className="font-display mt-1.5 text-xl font-bold">
                  {lastTicket.analysis.title}
                </div>
                <div className="font-mono-sys mt-1 text-xs text-[#94A3B8]">
                  {DEPARTMENT_META[lastTicket.analysis.department].label}
                </div>
                <Link
                  href="/app"
                  className="font-mono-sys mt-4 inline-block rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-bold uppercase text-[#081116]"
                >
                  VIEW ON 3D MAP →
                </Link>
              </div>
            )}
          </div>

          <div className="glass-panel flex flex-col justify-between overflow-hidden rounded-2xl lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/[0.1] px-6 py-4">
              <div className="font-mono-sys text-xs uppercase tracking-[0.14em] text-[#F4F1EA]">
                CURANCE BOT // LIVE SIMULATOR
              </div>
              <span className="font-mono-sys inline-flex items-center gap-2 text-xs uppercase text-[#34D399]">
                <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                ONLINE
              </span>
            </div>

            <div className="flex h-[380px] flex-col gap-3 overflow-y-auto p-6">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    m.sender === "citizen"
                      ? "self-end bg-[#F5C451] font-medium text-[#081116]"
                      : "self-start border border-white/[0.12] bg-white/[0.06] text-[#F4F1EA]"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {sending && (
                <div className="font-mono-sys self-start rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-4 py-2.5 text-xs uppercase text-[#2DD4BF]">
                  TRIAGING VIA CURANCE AI...
                </div>
              )}
            </div>

            <div>
              <div className="border-t border-white/[0.1] bg-white/[0.03] px-6 py-3">
                <div className="font-mono-sys mb-2 text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]">
                  1-CLICK SAMPLE WHATSAPP PAYLOADS
                </div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_CASES.map((s) => (
                    <button
                      key={s.id}
                      disabled={sending}
                      onClick={() => sendToBot(s.whatsappText)}
                      className="font-mono-sys rounded-lg border border-white/[0.16] bg-white/[0.05] px-3 py-1.5 text-xs uppercase text-[#F4F1EA] hover:border-[#F5C451] hover:text-[#F5C451] disabled:opacity-50 cursor-pointer"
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
                className="flex items-center gap-2 border-t border-white/[0.1] bg-[#081116]/60 p-3"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a WhatsApp civic report (e.g. 'Broken pole in MP Nagar Zone 2')..."
                  className="flex-1 bg-transparent px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#94A3B8] outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="font-mono-sys inline-flex items-center gap-2 rounded-lg bg-[#F5C451] px-5 py-2.5 text-xs font-bold uppercase text-[#081116] hover:bg-[#2DD4BF] disabled:opacity-40 cursor-pointer"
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
