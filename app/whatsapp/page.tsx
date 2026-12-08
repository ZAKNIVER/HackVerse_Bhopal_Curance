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
    <div className="min-h-screen bg-[#0A0A0A] text-[#F4F3EE]">
      <SiteNav />

      <main className="mx-auto max-w-[1440px] border-x border-[rgba(244,243,238,0.14)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-[rgba(244,243,238,0.14)] bg-[#F4F3EE] p-8 text-[#0A0A0A] lg:col-span-5 lg:border-b-0 lg:border-r lg:p-12">
            <div className="space-y-6">
              <div className="font-mono-sys text-xs font-semibold uppercase tracking-[0.16em] text-[#FF4500]">
                02 // TWILIO WHATSAPP SANDBOX
              </div>
              <h1 className="text-4xl font-bold uppercase tracking-[-0.04em] leading-[0.9] sm:text-6xl">
                ZERO-INSTALL WHATSAPP INTAKE.
              </h1>
              <p className="text-sm leading-relaxed text-[#27272A]">
                Citizens report directly over WhatsApp. The `/api/whatsapp`
                webhook ingests text and `MediaUrl0` photos, verifies severity
                with Curance AI, writes to Supabase, and returns safety advice
                via TwiML.
              </p>

              <div className="border-t border-[rgba(10,10,10,0.14)] pt-5">
                <div className="font-mono-sys mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#3F3F46]">
                  ENDPOINT CONTRACT
                </div>
                <ul className="font-mono-sys space-y-2 text-xs text-[#0A0A0A]">
                  <li>→ POST /api/whatsapp (TwiML + JSON)</li>
                  <li>→ BASIC AUTH MEDIAURL0 INGESTION</li>
                  <li>→ LIVE SYNC TO /APP COORDINATOR QUEUE</li>
                </ul>
              </div>
            </div>

            {lastTicket && (
              <div className="mt-8 border border-[#0A0A0A] bg-[#0A0A0A] p-5 text-[#F4F3EE]">
                <div className="font-mono-sys text-xs uppercase text-[#22C55E]">
                  TICKET CREATED // {lastTicket.id}
                </div>
                <div className="mt-1.5 text-lg font-bold">
                  {lastTicket.analysis.title}
                </div>
                <div className="font-mono-sys mt-1 text-xs uppercase text-[#A1A1AA]">
                  {DEPARTMENT_META[lastTicket.analysis.department].label}
                </div>
                <Link
                  href="/app"
                  className="font-mono-sys mt-4 inline-block bg-[#FF4500] px-4 py-2 text-xs font-semibold uppercase text-white"
                >
                  VIEW ON 3D MAP →
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between bg-[#0A0A0A] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[rgba(244,243,238,0.14)] px-6 py-4">
              <div className="font-mono-sys text-xs uppercase tracking-[0.16em] text-[#F4F3EE]">
                CURANCE BOT // LIVE SIMULATOR
              </div>
              <span className="font-mono-sys inline-flex items-center gap-2 text-xs uppercase text-[#22C55E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                ONLINE
              </span>
            </div>

            <div className="flex h-[380px] flex-col gap-3 overflow-y-auto p-6">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] whitespace-pre-wrap border px-4 py-3 text-xs leading-relaxed ${
                    m.sender === "citizen"
                      ? "self-end border-[#FF4500] bg-[#FF4500] text-white"
                      : "self-start border-[rgba(244,243,238,0.14)] bg-[#111111] text-[#F4F3EE]"
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {sending && (
                <div className="font-mono-sys self-start border border-[rgba(244,243,238,0.14)] bg-[#111111] px-4 py-2.5 text-xs uppercase text-[#FF4500]">
                  TRIAGING VIA CURANCE AI...
                </div>
              )}
            </div>

            <div>
              <div className="border-t border-[rgba(244,243,238,0.14)] bg-[#0E0E0E] px-6 py-3">
                <div className="font-mono-sys mb-2 text-xs uppercase tracking-[0.14em] text-[#A1A1AA]">
                  1-CLICK SAMPLE WHATSAPP PAYLOADS
                </div>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_CASES.map((s) => (
                    <button
                      key={s.id}
                      disabled={sending}
                      onClick={() => sendToBot(s.whatsappText)}
                      className="font-mono-sys border border-[rgba(244,243,238,0.2)] px-3 py-1.5 text-xs uppercase text-[#F4F3EE] hover:border-[#FF4500] hover:text-[#FF4500] disabled:opacity-50 cursor-pointer"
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
                className="flex items-center border-t border-[rgba(244,243,238,0.14)]"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a WhatsApp civic report (e.g. 'Broken pole in MP Nagar Zone 2')..."
                  className="flex-1 bg-[#0A0A0A] px-6 py-4 text-xs text-[#F4F3EE] placeholder-[#A1A1AA] outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="font-mono-sys inline-flex items-center gap-2 border-l border-[rgba(244,243,238,0.14)] bg-[#F4F3EE] px-6 py-4 text-xs font-semibold uppercase text-[#0A0A0A] hover:bg-[#FF4500] hover:text-white disabled:opacity-40 cursor-pointer"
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
