"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BriefcaseBusiness, UserRound } from "lucide-react";
import { ChatInput } from "@/components/ChatInput";
import { Wordmark } from "@/components/Wordmark";
import { FOCUS_SKILLS } from "@/lib/portfolio";
import { AvatarSlot } from "./Avatar";
import { Decode, clamp01, useReducedMotion } from "./motion";
import { sceneState } from "./scene-state";

const CALLOUTS = [
  {
    title: "Education",
    lines: ["BSc Computer Science, final year", "Ton Duc Thang University"],
    at: 0.1,
  },
  {
    title: "What I do",
    lines: [
      "I turn messy data and real-world problems into practical machine-learning tools, dashboards, and dependable software.",
    ],
    at: 0.3,
  },
  { title: "Focus", lines: FOCUS_SKILLS, at: 0.52 },
  {
    title: "Building now",
    lines: ["POS financial systems for two schools", "2026 – Present"],
    at: 0.74,
  },
];

/**
 * The hero is a sheet lying over a dark stage. Scrolling tilts the sheet away,
 * then the stage pins while a beam turns the figure into a hologram.
 */
export function HeroStage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    const hero = heroRef.current;
    const stage = stageRef.current;
    if (!root || !hero || !stage || reduced) return;

    const target = { lift: 0, scan: 0 };
    const current = { lift: 0, scan: 0 };
    let frame = 0;
    let last = 0;

    const read = () => {
      const vh = window.innerHeight;
      const stageBox = stage.getBoundingClientRect();
      target.lift = clamp01(1 - hero.getBoundingClientRect().bottom / vh);
      target.scan = clamp01((-stageBox.top - vh) / (stageBox.height - vh * 2));
    };

    const apply = () => {
      sceneState.lift = current.lift;
      sceneState.scan = current.scan;
      root.style.setProperty("--lift", current.lift.toFixed(4));
      if (countRef.current) {
        const percent = Math.round(clamp01(current.scan / 0.9) * 100);
        countRef.current.textContent = String(percent).padStart(3, "0");
      }
      setStep(CALLOUTS.filter((c) => current.scan >= c.at).length);
    };

    // Ease towards the scroll position so wheel steps feel continuous.
    const tick = (now: number) => {
      const blend = 1 - Math.exp(-10 * Math.min((now - last) / 1000, 0.05));
      last = now;
      current.lift += (target.lift - current.lift) * blend;
      current.scan += (target.scan - current.scan) * blend;
      const settled =
        Math.abs(target.lift - current.lift) + Math.abs(target.scan - current.scan) < 0.0008;
      if (settled) Object.assign(current, target);
      apply();
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const onScroll = () => {
      read();
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  // Floating tiles drift against the pointer at different depths.
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (event: PointerEvent) => {
      hero.style.setProperty("--px", (event.clientX / window.innerWidth - 0.5).toFixed(3));
      hero.style.setProperty("--py", (event.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    hero.addEventListener("pointermove", onMove, { passive: true });
    return () => hero.removeEventListener("pointermove", onMove);
  }, [reduced]);

  return (
    <div ref={rootRef} className="hp-scene">
      <section ref={heroRef} className="hp-hero" id="top">
        <div className="hp-hero-paper" aria-hidden="true" />
        <div className="hp-hero-sheet">
          <header className="hp-bar">
            <a href="#top">
              Thiha Aung<span>.</span>
            </a>
            <a href="https://github.com/ZaidenxThiha" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </header>

          <Wordmark />

          <div className="hp-hero-copy">
            <p className="hp-chip">
              <i aria-hidden="true" /> Open to AI &amp; data opportunities
            </p>
            <p className="hp-tag hp-role">
              <Decode text="Hey, I'm Thiha" active />
            </p>
            <h1>
              <span className="hp-mask"><span>AI Engineer</span></span>{" "}
              <span className="hp-mask"><span className="hp-gradient">&amp; Data Analyst</span></span>
            </h1>
            <p className="hp-lede">
              I turn messy data and real-world problems into practical machine-learning
              tools, dashboards, and dependable software.
            </p>
            <div className="hp-actions">
              <a href="#work">
                <BriefcaseBusiness size={17} aria-hidden="true" /> View my work
              </a>
              <a href="#profile" className="liquid-glass">
                <UserRound size={17} aria-hidden="true" /> About me
              </a>
            </div>
            <div className="hp-ask">
              <span className="hp-memoji" aria-hidden="true">
                <Image src="/images/memoji/portrait-hq.png" alt="" width={72} height={72} />
                <Image src="/images/memoji/portrait-wink.png" alt="" width={72} height={72} />
              </span>
              <div>
                <p>Or ask my portfolio assistant</p>
                <ChatInput />
              </div>
            </div>
          </div>

          <div className="hp-hero-figure">
            <div className="hp-tile hp-tile-bars" aria-hidden="true">
              {[42, 68, 54, 88, 73].map((height, i) => (
                <i key={height} style={{ height: `${height}%`, animationDelay: `${i * -0.7}s` }} />
              ))}
            </div>
            <div className="hp-tile hp-tile-code" aria-hidden="true">
              <b>model</b>.fit(X, y)
              <br />
              <b>model</b>.explain()
              <em />
            </div>
            <div className="hp-tile hp-tile-curve" aria-hidden="true">
              <svg viewBox="0 0 120 70" fill="none">
                <path d="M6 64 114 6" strokeDasharray="3 5" />
                <path d="M6 64C14 22 40 9 114 6" pathLength={1} />
              </svg>
            </div>
            <AvatarSlot name="hero" className="hp-slot-hero" />
          </div>
        </div>
      </section>

      <section ref={stageRef} className="hp-stage" aria-label="Profile">
        <span id="profile" className="hp-stage-anchor" />
        <div className="hp-stage-pin">
          <div className="hp-grid" aria-hidden="true" />
          <div className="hp-scanner" data-avatar="stage" aria-hidden="true">
            <div className="hp-base"><i /><i /><i /></div>
            <span ref={countRef} className="hp-count">000</span>
          </div>
          {CALLOUTS.map((callout, i) => (
            <div
              key={callout.title}
              className={`hp-callout hp-callout-${i + 1} ${step > i ? "is-on" : ""} ${
                step === i + 1 ? "is-latest" : ""
              }`}
            >
              <h2>{callout.title}</h2>
              {callout.lines.map((line) => (
                <p key={line}>
                  <Decode text={line} active={step > i} />
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
