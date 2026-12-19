"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { formatTaka } from "@/lib/format";

type ChatItem = { id: string; title: string; price: number };
type ChatMessage = {
  who: "bot" | "you";
  text: string;
  items?: ChatItem[];
};

const initialMessages: ChatMessage[] = [
  {
    who: "bot",
    text: "Hi there! Looking for something special? Tell me what you need and I’ll help you find it.",
  },
];

const suggestions = ["Furniture under 10,000", "How do I sell?"];

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const ask = async (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;

    setMessages((current) => [...current, { who: "you", text }]);
    setInput("");
    setTyping(true);

    try {
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setMessages((current) => [
          ...current,
          {
            who: "bot",
            text:
              result?.error?.message ||
              "I couldn’t answer that right now. Please try again in a moment.",
          },
        ]);
        return;
      }
      setMessages((current) => [
        ...current,
        {
          who: "bot",
          text: result?.data?.answer || "I couldn’t find a suitable answer right now.",
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        { who: "bot", text: "Something went wrong. Please try again." },
      ]);
    } finally {
      setTyping(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void ask(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="mb-3 flex h-[470px] w-[min(360px,calc(100vw-40px))] flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-primary p-4 text-white">
            <div>
              <strong>Bechedaw Assistant</strong>
              <p className="mt-1 text-xs text-white/80">
                Here to help you find a good thing
              </p>
            </div>
            <button
              type="button"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              <X size={19} />
            </button>
          </div>

          <div
            ref={listRef}
            className="flex flex-1 flex-col gap-3 overflow-auto p-4"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[90%] rounded-xl p-3 text-sm leading-5 ${
                  message.who === "you"
                    ? "self-end bg-primary text-white"
                    : "self-start bg-muted"
                }`}
              >
                <p>{message.text}</p>
                {message.items?.map((item) => (
                  <Link
                    key={item.id}
                    href={`/listings/${item.id}`}
                    onClick={() => setOpen(false)}
                    className="mt-2 block rounded-lg bg-white p-2 text-foreground"
                  >
                    {item.title} · {formatTaka(item.price)}
                  </Link>
                ))}
              </div>
            ))}
            {typing ? (
              <p className="text-xs text-muted-foreground">
                Assistant is typing...
              </p>
            ) : null}
          </div>

          <div className="flex gap-2 overflow-auto px-3 pb-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void ask(suggestion)}
                className="whitespace-nowrap rounded-full border border-border px-3 py-1.5 text-xs"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t border-border p-3">
            <input
              aria-label="Message assistant"
              className="field min-w-0 flex-1"
              placeholder="Ask me anything..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={typing}
              className="rounded-lg bg-primary px-3 text-white"
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full bg-primary px-5 py-4 font-bold text-white shadow-xl"
      >
        <MessageCircle size={19} />
        <span className="hidden sm:inline">Need a hand?</span>
      </button>
    </div>
  );
}
