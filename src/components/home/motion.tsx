"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

export const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

export function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** Adds `is-in` the first time the element enters the viewport. */
export function InView({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${className} ${seen ? "is-in" : ""}`}>
      {children}
    </div>
  );
}

/** Section title: the tag wipes in, then the title rises out of a mask. */
export function SectionHeading({ tag, title }: { tag: string; title: string }) {
  return (
    <InView className="hp-heading">
      <span className="hp-tag">{tag}</span>
      <h2 className="hp-mask">
        <span>{title}</span>
      </h2>
    </InView>
  );
}

const GLYPHS = "ABCDEFGHKLMNPRSTUVXYZ0123456789#/<>";

/** Types text out behind a short trail of random glyphs. */
export function Decode({ text, active }: { text: string; active: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      el.textContent = text;
      return;
    }
    if (!active) {
      el.textContent = "";
      return;
    }
    const duration = Math.min(300 + text.length * 14, 1300);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = clamp01((now - start) / duration);
      const settled = Math.floor(progress * text.length);
      let trail = "";
      for (const char of text.slice(settled, settled + 3)) {
        trail += char === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = text.slice(0, settled) + trail;
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, active, reduced]);

  // The transparent copy holds the layout and is what screen readers get.
  return (
    <span className="hp-decode">
      <span>{text}</span>
      <span ref={ref} aria-hidden="true" />
    </span>
  );
}
