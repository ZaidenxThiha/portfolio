"use client";

import { useEffect, useRef } from "react";
import { EDUCATION, EXPERIENCE, type TimelineItem } from "@/lib/portfolio";
import { SortHeading } from "./motion";

function Branch({ title, items }: { title: string; items: TimelineItem[] }) {
  return (
    <div className="hp-branch">
      <h3>{title}</h3>
      <ol>
        {items.map((item) => (
          <li key={`${item.title}-${item.org}`} className="hp-commit">
            <h4>{item.title}</h4>
            <p className="hp-org">{item.org}</p>
            {item.period && <p className="hp-meta">{item.period}</p>}
            {item.points.map((point) => (
              <p key={point}>{point}</p>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Work and study drawn as two Git branches that merge into today. */
export function Journey() {
  const ref = useRef<HTMLDivElement>(null);

  // The branches grow down to the reading position; commits fill as they are reached.
  useEffect(() => {
    const graph = ref.current;
    if (!graph) return;
    const branches = Array.from(graph.querySelectorAll<HTMLElement>(".hp-branch"));
    const commits = Array.from(graph.querySelectorAll<HTMLElement>(".hp-commit"));
    let frame = 0;
    const update = () => {
      frame = 0;
      const reading = window.innerHeight * 0.72;
      branches.forEach((branch) => {
        const box = branch.getBoundingClientRect();
        const grown = Math.min(Math.max((reading - box.top) / box.height, 0), 1);
        branch.style.setProperty("--grown", grown.toFixed(3));
      });
      commits.forEach((commit) => {
        commit.classList.toggle("is-ahead", commit.getBoundingClientRect().top + 12 > reading);
      });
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
    <section id="journey" className="hp-sheet hp-journey">
      <div className="hp-wrap">
        <SortHeading>From Mandalay to Saigon</SortHeading>
        <div ref={ref} className="hp-graph">
          <p className="hp-merge">
            <span>Today</span>
          </p>
          <Branch title="Experience" items={EXPERIENCE} />
          <Branch title="Education" items={EDUCATION} />
        </div>
      </div>
    </section>
  );
}
