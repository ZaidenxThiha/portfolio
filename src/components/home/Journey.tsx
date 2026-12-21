"use client";

import { useEffect, useRef } from "react";
import { EDUCATION, EXPERIENCE, type TimelineItem } from "@/lib/portfolio";
import { InView, SectionHeading, clamp01 } from "./motion";

function Track({ title, items }: { title: string; items: TimelineItem[] }) {
  const ref = useRef<HTMLOListElement>(null);

  // The line draws itself down to the reading position.
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      const drawn = clamp01((window.innerHeight * 0.7 - box.top) / box.height);
      list.style.setProperty("--drawn", drawn.toFixed(3));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <div className="hp-panel liquid-glass">
      <h3>{title}</h3>
      <ol ref={ref} className="hp-line">
        {items.map((item) => (
          <li key={`${item.title}-${item.org}`}>
            <InView className="hp-stop">
              {item.period && <p className="hp-meta">{item.period}</p>}
              <h4>{item.title}</h4>
              <p className="hp-org">{item.org}</p>
              {item.points.map((point) => (
                <p key={point}>{point}</p>
              ))}
            </InView>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Journey() {
  return (
    <section id="journey" className="hp-sheet hp-journey">
      <div className="hp-wrap">
        <SectionHeading tag="Mandalay to Saigon" title="Journey" />
        <div className="hp-tracks">
          <Track title="Experience" items={EXPERIENCE} />
          <Track title="Education" items={EDUCATION} />
        </div>
      </div>
    </section>
  );
}
