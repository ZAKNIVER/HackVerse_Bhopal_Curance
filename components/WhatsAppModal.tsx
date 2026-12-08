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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0E0E]/45 backdrop-blur-xs p-4">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-none border border-[rgba(14,14,14,0.22)] bg-[#FFFFFF] text-[#0E0E0E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-4 py-3.5">
          <div>
            <div className="font-mono-sys text-xs font-medium uppercase tracking-[0.16em] text-[#0E0E0E]">
              CURANCE // WHATSAPP BOT
            </div>
            <div className="font-mono-sys text-[10px] uppercase tracking-[0.14em] text-[#787570]">
              TWILIO WEBHOOK + CURANCE AI
            </div>
          </div>
          <button
            onClick={onClose}
            className="border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] p-1.5 text-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex max-h-[340px] min-h-[260px] flex-col gap-3 overflow-y-auto bg-[#FFFFFF] p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[88%] whitespace-pre-wrap border px-3.5 py-2.5 text-xs leading-relaxed ${
                m.sender === "user"
                  ? "self-end border-[#0E0E0E] bg-[#0E0E0E] text-[#FFFFFF]"
                  : "self-start border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] text-[#0E0E0E]"
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div className="font-mono-sys self-start border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-3.5 py-2 text-xs uppercase text-[#B45309]">
              ROUTING VIA CURANCE AI...
            </div>
          )}
        </div>

        <div className="border-t border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-4 py-3">
          <div className="font-mono-sys mb-2 text-[10px] uppercase tracking-[0.16em] text-[#787570]">
            SIMULATE INCOMING WHATSAPP
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_CASES.map((s) => (
              <button
                key={s.id}
                disabled={sending}
                onClick={() => sendWhatsApp(s.whatsappText)}
                className="font-mono-sys border border-[rgba(14,14,14,0.18)] bg-[#FFFFFF] px-2.5 py-1 text-[11px] uppercase text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#FFFFFF] disabled:opacity-50 cursor-pointer"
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
          className="flex items-center border-t border-[rgba(14,14,14,0.14)] bg-[#FFFFFF]"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type WhatsApp civic report..."
            className="flex-1 bg-[#FFFFFF] px-4 py-3 text-xs text-[#0E0E0E] placeholder-[#787570] outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-full items-center justify-center border-l border-[rgba(14,14,14,0.14)] bg-[#0E0E0E] px-4 py-3 text-[#FFFFFF] hover:bg-[#262626] disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
