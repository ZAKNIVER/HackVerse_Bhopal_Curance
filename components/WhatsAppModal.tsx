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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-none border border-[rgba(244,243,238,0.2)] bg-[#0A0A0A] text-[#F4F3EE]">
        <div className="flex items-center justify-between border-b border-[rgba(244,243,238,0.14)] px-4 py-3.5">
          <div>
            <div className="font-mono-sys text-xs font-semibold uppercase tracking-[0.16em] text-[#F4F3EE]">
              CURANCE // WHATSAPP BOT
            </div>
            <div className="font-mono-sys text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
              TWILIO WEBHOOK + CURANCE AI
            </div>
          </div>
          <button
            onClick={onClose}
            className="border border-[rgba(244,243,238,0.14)] p-1.5 text-[#A1A1AA] hover:border-[#FF4500] hover:text-[#FF4500] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex max-h-[340px] min-h-[260px] flex-col gap-3 overflow-y-auto p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[88%] whitespace-pre-wrap border px-3.5 py-2.5 text-xs leading-relaxed ${
                m.sender === "user"
                  ? "self-end border-[#FF4500] bg-[#FF4500] text-white"
                  : "self-start border-[rgba(244,243,238,0.14)] bg-[#111111] text-[#F4F3EE]"
              }`}
            >
              {m.text}
            </div>
          ))}
          {sending && (
            <div className="font-mono-sys self-start border border-[rgba(244,243,238,0.14)] bg-[#111111] px-3.5 py-2 text-xs uppercase text-[#FF4500]">
              ROUTING VIA CURANCE AI...
            </div>
          )}
        </div>

        <div className="border-t border-[rgba(244,243,238,0.14)] bg-[#0E0E0E] px-4 py-3">
          <div className="font-mono-sys mb-2 text-[10px] uppercase tracking-[0.16em] text-[#A1A1AA]">
            SIMULATE INCOMING WHATSAPP
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_CASES.map((s) => (
              <button
                key={s.id}
                disabled={sending}
                onClick={() => sendWhatsApp(s.whatsappText)}
                className="font-mono-sys border border-[rgba(244,243,238,0.2)] bg-[#0A0A0A] px-2.5 py-1 text-[11px] uppercase text-[#F4F3EE] hover:border-[#FF4500] hover:text-[#FF4500] disabled:opacity-50 cursor-pointer"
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
          className="flex items-center border-t border-[rgba(244,243,238,0.14)]"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type WhatsApp civic report..."
            className="flex-1 bg-[#0A0A0A] px-4 py-3 text-xs text-[#F4F3EE] placeholder-[#A1A1AA] outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-full items-center justify-center border-l border-[rgba(244,243,238,0.14)] bg-[#F4F3EE] px-4 py-3 text-[#0A0A0A] hover:bg-[#FF4500] hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
