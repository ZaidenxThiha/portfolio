"use client";

import { useEffect, useRef, useState } from "react";
import { createDataStory } from "./data-story";
import { clamp01, useReducedMotion } from "./motion";
import { sceneState } from "./scene-state";

const STEPS = [
  {
    title: "Start with messy data",
    text: "I’m a final-year Computer Science student at Ton Duc Thang University, and most problems reach me like this.",
    until: 0.2,
  },
  {
    title: "Find the groups",
    text: "I clean and explore it with Python and SQL until the pattern shows.",
    until: 0.47,
  },
  {
    title: "Train a model",
    text: "Then machine learning does the predicting, such as which students may drop out.",
    until: 0.74,
  },
  {
    title: "Ship something useful",
    text: "It ends as a dashboard or software people rely on. Since 2026 that includes financial systems for two schools.",
    until: 1.01,
  },
];

/** Pinned chapter: scrolling turns one set of points from noise into a chart. */
export function DataStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const story = createDataStory(canvas);
    let frame = 0;
    let visible = false;
    let current = 0;
    let last = 0;
    let pointer: [number, number] | null = null;

    const loop = (now: number) => {
      const box = section.getBoundingClientRect();
      const target = clamp01(-box.top / (box.height - window.innerHeight));
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      current += (target - current) * (1 - Math.exp(-9 * delta));
      const next = STEPS.findIndex((s) => current < s.until);
      sceneState.step = next;
      setStep(next);
      story.draw(current, now / 1000, pointer);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };

    const observer = new ResizeObserver(() => {
      story.resize();
      if (reduced) story.draw(0.66, 0, null);
    });
    observer.observe(canvas);
    if (reduced) {
      sceneState.step = 2;
      return () => observer.disconnect();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    });
    io.observe(section);
    const onMove = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer = [event.clientX - box.left, event.clientY - box.top];
    };
    const onLeave = () => {
      pointer = null;
    };
    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      io.disconnect();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <section ref={sectionRef} id="profile" className="hp-story" aria-label="Profile">
      <div className="hp-story-pin">
        <ol className="hp-steps">
          {STEPS.map(({ title, text }, i) => (
            <li key={title} className={i === step ? "is-on" : i < step ? "is-past" : undefined}>
              <h2>{title}</h2>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="hp-progress" aria-hidden="true">
          {STEPS.map(({ title }, i) => (
            <i key={title} className={i <= step ? "is-done" : undefined} />
          ))}
        </div>
        <canvas ref={canvasRef} className="hp-data" aria-hidden="true" />
        <div data-avatar="stage" className="hp-slot-stage" />
      </div>
    </section>
  );
}
