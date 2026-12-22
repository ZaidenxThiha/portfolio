"use client";

import { useEffect, useRef } from "react";
import { ChatInput } from "@/components/ChatInput";
import { AvatarSlot } from "./Avatar";
import { clamp01 } from "./motion";
import { PathGrid } from "./PathGrid";
import { sceneState } from "./scene-state";

export function Hero() {
  const ref = useRef<HTMLElement>(null);

  // Tells the character how far the hero has scrolled away.
  useEffect(() => {
    const update = () => {
      const bottom = ref.current?.getBoundingClientRect().bottom ?? 0;
      sceneState.lift = clamp01(1 - bottom / window.innerHeight);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section ref={ref} className="hp-hero" id="top">
      <div className="hp-hero-field">
        <PathGrid start={[0.06, 0.94]} end={[0.9, 0.36]} />
      </div>
      <header className="hp-bar">
        <a href="#top">Thiha Aung</a>
        <a href="https://github.com/ZaidenxThiha" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </header>
      <div className="hp-hero-copy">
        <h1>
          Thiha Aung, <br />
          AI engineer <br />
          &amp; data analyst
        </h1>
        <p className="hp-lede">
          I turn messy data into practical machine-learning tools, dashboards and dependable
          software.
        </p>
        <div className="hp-actions">
          <a href="#work">View my work</a>
          <a href="#profile">About me</a>
        </div>
        <div className="hp-ask">
          <ChatInput />
        </div>
      </div>
      <AvatarSlot name="hero" className="hp-slot-hero" />
    </section>
  );
}
