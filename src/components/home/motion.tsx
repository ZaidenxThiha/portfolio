"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";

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

/** Order the letters start in: a fixed shuffle, so every visit looks the same. */
function shuffled(length: number) {
  const order = Array.from({ length }, (_, i) => i);
  let seed = length * 7919;
  for (let i = length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Section title whose letters start out of order and are put right by an
 * insertion sort, one insertion per beat, when the title scrolls into view.
 */
export function SortHeading({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const row = ref.current;
    if (!row || reduced) return;
    const letters = Array.from(row.querySelectorAll<HTMLElement>("i"));
    const box = letters.map((el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth }));

    // Each printed line is its own list to sort.
    const lines: { slots: number[]; order: number[] }[] = [];
    letters.forEach((_, i) => {
      if (i === 0 || box[i].y !== box[i - 1].y) lines.push({ slots: [], order: [] });
      lines[lines.length - 1].slots.push(i);
    });
    lines.forEach((entry) => {
      entry.order = shuffled(entry.slots.length).map((at) => entry.slots[at]);
    });

    // Letters are set side by side at their own widths; word gaps keep their place.
    const place = ({ slots, order }: (typeof lines)[number]) => {
      let x = box[slots[0]].x;
      order.forEach((letter, at) => {
        if (at > 0) {
          const before = box[slots[at - 1]];
          x += box[slots[at]].x - before.x - before.w;
        }
        const move = x - box[letter].x;
        letters[letter].style.transform = Math.abs(move) > 0.5 ? `translateX(${move}px)` : "";
        x += box[letter].w;
      });
    };

    const timers: number[] = [];
    const sortFrom = (entry: (typeof lines)[number], next: number) => {
      const { order } = entry;
      if (next >= order.length) return;
      const letter = order[next];
      let at = next;
      while (at > 0 && order[at - 1] > letter) at--;
      if (at !== next) {
        order.splice(next, 1);
        order.splice(at, 0, letter);
        letters[letter].classList.add("is-moving");
        place(entry);
        timers.push(window.setTimeout(() => letters[letter].classList.remove("is-moving"), 260));
      }
      const beat = at === next ? 0 : Math.min(85, 1500 / order.length);
      timers.push(window.setTimeout(() => sortFrom(entry, next + 1), beat));
    };
    // Titles already on screen stay as they are.
    if (row.getBoundingClientRect().top < window.innerHeight) return;
    lines.forEach(place);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        timers.push(window.setTimeout(() => lines.forEach((entry) => sortFrom(entry, 1)), 180));
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    io.observe(row);
    return () => {
      io.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      letters.forEach((el) => {
        el.style.transform = "";
        el.classList.remove("is-moving");
      });
    };
  }, [reduced]);

  return (
    <h2 className="hp-title" aria-label={children}>
      <span ref={ref} aria-hidden="true">
        {children.split(" ").map((word, w) => (
          // The space sits outside the word so long titles can wrap there.
          <Fragment key={w}>
            <span>
              {Array.from(word, (letter, l) => (
                <i key={l}>{letter}</i>
              ))}
            </span>{" "}
          </Fragment>
        ))}
      </span>
    </h2>
  );
}
