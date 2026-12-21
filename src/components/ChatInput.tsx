"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

/** "Ask me anything…" pill. Submitting routes to /chat?query=… */
export function ChatInput() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    router.push(`/chat?query=${encodeURIComponent(q)}`);
  }

  return (
    <form onSubmit={onSubmit} className="relative mx-auto w-full max-w-xl lg:mx-0">
      <label htmlFor="portfolio-question" className="sr-only">Ask Thiha about his work</label>
      <div className="liquid-glass mx-auto flex items-center rounded-full py-2.5 pr-2 pl-5 transition-shadow focus-within:ring-4 focus-within:ring-blue-500/15 sm:pl-6">
        <input
          id="portfolio-question"
          type="text"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask about my projects or experience…"
          className="w-full min-w-0 border-none bg-transparent text-sm text-neutral-800 placeholder:text-neutral-500 focus:outline-none sm:text-base"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label="Submit question"
          className="flex shrink-0 items-center justify-center rounded-full bg-[#0171E3] p-2.5 text-white shadow-md shadow-blue-500/20 transition-[background,transform,opacity] hover:scale-105 hover:bg-blue-600 disabled:scale-100 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </form>
  );
}
