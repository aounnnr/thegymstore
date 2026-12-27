"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ChatReply } from "./types";
import type { ChatMessage } from "./context";

/** Turns /products/slug paths into links. Everything else stays plain text. */
function renderText(text: string) {
  return text.split(/(\/products\/[a-z0-9-]+)/g).map((part, i) =>
    /^\/products\/[a-z0-9-]+$/.test(part) ? (
      <Link key={i} href={part} className="underline">
        {part}
      </Link>
    ) : (
      part
    ),
  );
}

export function ChatWidget({
  action,
  title = "Chat with us",
  greeting = "Hi! Ask me about our products, delivery or cash on delivery.",
  placeholder = "Type your question",
}: {
  action: (messages: ChatMessage[]) => Promise<ChatReply>;
  title?: string;
  greeting?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, pending, open]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || pending) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setText("");
    setError(null);
    start(async () => {
      const r = await action(next);
      if ("reply" in r)
        setMessages([...next, { role: "assistant", content: r.reply }]);
      else setError(r.error);
    });
  }

  return (
    <div className="fixed bottom-4 right-4 z-20 flex flex-col items-end gap-2">
      {open && (
        <section
          aria-label={title}
          className="flex h-[28rem] max-h-[75vh] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--soft)] shadow-xl"
        >
          <header className="bg-[var(--brand)] px-4 py-3 text-sm font-semibold uppercase tracking-wider text-white">
            {title}
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
            <p className="rounded-xl bg-[var(--soft)] p-2">{greeting}</p>
            {messages.map((m, i) => (
              <p
                key={i}
                className={`whitespace-pre-line rounded-xl p-2 ${m.role === "user" ? "ml-8 bg-[var(--brand)] text-white" : "mr-8 bg-[var(--soft)]"}`}
              >
                {m.role === "assistant" ? renderText(m.content) : m.content}
              </p>
            ))}
            {pending && <p className="text-neutral-500">Typing…</p>}
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            <div ref={end} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t p-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              aria-label="Your message"
              placeholder={placeholder}
              className="min-w-0 flex-1"
            />
            <button className="btn" disabled={pending || !text.trim()}>
              Send
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Open chat"}
        className="btn flex h-14 w-14 items-center justify-center !rounded-full !p-0 shadow-lg"
      >
        {open ? (
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          </svg>
        )}
      </button>
    </div>
  );
}
