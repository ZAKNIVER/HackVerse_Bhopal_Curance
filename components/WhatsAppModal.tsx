"use client";

import React, { useState } from "react";
import { Send, X } from "lucide-react";
import { SAMPLE_CASES } from "@/lib/samples";
import { CivicTicket } from "@/lib/types";

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  onTicketCreated: (tickets: CivicTicket[], created: CivicTicket) => void;
}

interface ChatMsg {
  sender: "user" | "bot";
  text: string;
}

export default function WhatsAppModal({
  open,
  onClose,
  onTicketCreated,
}: WhatsAppModalProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      sender: "bot",
      text: "CURANCE WHATSAPP GATEWAY (/api/whatsapp). Send any civic hazard + location or trigger a preset below.",
    },
  ]);

  if (!open) return null;

  async function sendWhatsApp(textToSend: string) {
    if (!textToSend.trim() || sending) return;
    setSending(true);
    setMessages((prev) => [...prev, { sender: "user", text: textToSend }]);
    setInput("");

    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          citizenName: "WhatsApp Citizen",
          from: "+91 98260 11223",
        }),
      });
      const data = (await res.json()) as {
        ticket?: CivicTicket;
        tickets?: CivicTicket[];
        replyText?: string;
      };
      if (res.ok && data.ticket && data.tickets && data.replyText) {
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: data.replyText as string },
        ]);
        onTicketCreated(data.tickets, data.ticket);
      } else {
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: "ERROR: Could not process WhatsApp payload." },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "ERROR: Network failure hitting /api/whatsapp." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#081116]/75 p-4 backdrop-blur-md">
      <div className="glass-panel flex w-full max-w-md flex-col overflow-hidden rounded-2xl text-[#F4F1EA]">
        <div className="flex items-center justify-between border-b border-white/[0.1] px-4 py-3.5">
          <div>
            <div className="font-mono-sys text-xs font-bold uppercase tracking-[0.14em] text-[#F4F1EA]">
              CURANCE // WHATSAPP BOT
            </div>
            <div className="font-mono-sys text-[10px] uppercase tracking-[0.12em] text-[#2DD4BF]">
              TWILIO WEBHOOK + CURANCE AI
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/[0.14] p-1.5 text-[#94A3B8] hover:border-[#F5C451] hover:text-[#F5C451] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex max-h-[340px] min-h-[260px] flex-col gap-3 overflow-y-auto p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.sender === "user"
                  ? "self-end bg-[#F5C451] font-medium text-[#081116]"
                  : "self-start border border-white/[0.12] bg-white/[0.06] text-[#F4F1EA]"
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div className="font-mono-sys self-start rounded-xl border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3.5 py-2 text-xs uppercase text-[#2DD4BF]">
              ROUTING VIA CURANCE AI...
            </div>
          )}
        </div>

        <div className="border-t border-white/[0.1] bg-white/[0.03] px-4 py-3">
          <div className="font-mono-sys mb-2 text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
            SIMULATE INCOMING WHATSAPP
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_CASES.map((s) => (
              <button
                key={s.id}
                disabled={sending}
                onClick={() => sendWhatsApp(s.whatsappText)}
                className="font-mono-sys rounded-lg border border-white/[0.16] bg-white/[0.05] px-2.5 py-1 text-[11px] uppercase text-[#F4F1EA] hover:border-[#F5C451] hover:text-[#F5C451] disabled:opacity-50 cursor-pointer"
              >
                {s.badge}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendWhatsApp(input);
          }}
          className="flex items-center gap-2 border-t border-white/[0.1] bg-[#081116]/60 p-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type WhatsApp civic report..."
            className="flex-1 bg-transparent px-3 py-2 text-xs text-[#F4F1EA] placeholder-[#94A3B8] outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C451] text-[#081116] hover:bg-[#2DD4BF] disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
