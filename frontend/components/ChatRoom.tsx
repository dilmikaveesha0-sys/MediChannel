"use client";

import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { apiFetch } from "@/lib/api";
import { ChatMessage } from "@/lib/types";
import { createStompClient, fetchWsToken, safeJsonParse } from "@/lib/ws";

interface ChatRoomProps {
  appointmentId: number;
  currentUserId: number;
  readOnly: boolean;
}

export default function ChatRoom({
  appointmentId,
  currentUserId,
  readOnly,
}: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const clientRef = useRef<Client | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    apiFetch<ChatMessage[]>(`/chat/${appointmentId}`)
      .then((history) => {
        if (active) setMessages(history);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load chat history");
      });

    fetchWsToken().then((token) => {
      if (!active || !token) return;
      const client = createStompClient(
        token,
        (c) => {
          c.subscribe(`/topic/chat/${appointmentId}`, (msg) => {
            const incoming = safeJsonParse<ChatMessage>(msg);
            if (!incoming) return;
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          });

          c.subscribe(`/topic/chat/${appointmentId}/typing`, (msg) => {
            const payload = safeJsonParse<{ senderId: number; typing: boolean }>(msg);
            if (payload && payload.senderId !== currentUserId) {
              setOtherTyping(payload.typing);
            }
          });
        },
        setConnected
      );
      clientRef.current = client;
    });

    return () => {
      active = false;
      clientRef.current?.deactivate();
    };
  }, [appointmentId, currentUserId]);

  function notifyTyping(typing: boolean) {
    if (readOnly || !clientRef.current?.connected) return;
    clientRef.current.publish({
      destination: `/app/chat/${appointmentId}/typing`,
      body: JSON.stringify({ typing }),
    });
  }

  function handleTextChange(val: string) {
    setText(val);
    notifyTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => notifyTyping(false), 1500);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly || !text.trim()) return;
    if (text.trim().length > 1000) {
      setError("Message must not exceed 1000 characters.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const sent = await apiFetch<ChatMessage>(`/chat/${appointmentId}`, {
        method: "POST",
        body: JSON.stringify({ message: text.trim() }),
      });
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
      setText("");
      notifyTyping(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col rounded-3xl border border-[#28311F]/15 bg-[#EEF0E4]/65 shadow-sm">
      <div className="flex items-center justify-between border-b border-[#28311F]/10 px-4 py-3">
        <div>
          <h4 className="text-sm font-bold text-[#28311F]">
            Encrypted Consultation Chat
          </h4>
          <p className="text-xs text-[#535E49]">
            AES-256-GCM encrypted • Private to patient &amp; treating doctor
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            connected
              ? "bg-[#A9D18E]/40 text-[#1E2917]"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-[#2C3A22]" : "bg-amber-500"
            }`}
          />
          {connected ? "Connected" : "Reconnecting..."}
        </span>
      </div>

      <div className="h-72 space-y-3 overflow-y-auto bg-white/50 p-4">
        {messages.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#647058]">
            No messages yet. Start the consultation conversation below.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
              >
                <span className="mb-1 text-[11px] font-medium text-[#535E49]">
                  {m.senderName} ({m.senderRole})
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${
                    mine
                      ? "bg-[#2C3A22] text-[#EEF0E4]"
                      : "border border-[#28311F]/15 bg-white text-[#28311F]"
                  }`}
                >
                  {m.message}
                </div>
              </div>
            );
          })
        )}
        {otherTyping && (
          <p className="text-xs italic text-[#535E49]">Typing...</p>
        )}
      </div>

      {error && (
        <p className="bg-rose-100 px-4 py-2 text-xs font-medium text-rose-800">
          {error}
        </p>
      )}

      {readOnly ? (
        <div className="border-t border-[#28311F]/10 bg-white/40 px-4 py-3 text-center text-xs font-medium text-[#535E49]">
          Consultation has ended or is not active. Chat is read-only.
        </div>
      ) : (
        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-[#28311F]/10 p-3"
        >
          <input
            type="text"
            maxLength={1000}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Type a message (max 1000 chars)..."
            className="flex-1 rounded-full border border-[#28311F]/20 bg-white px-4 py-2 text-sm text-[#28311F] outline-none focus:border-[#2C3A22]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="moss-pill rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Send <span className="arrow-nudge">↗</span>
          </button>
        </form>
      )}
    </div>
  );
}
