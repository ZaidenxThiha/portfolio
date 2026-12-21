"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

type Expression = "open" | "blink" | "wink";

const expressionImages: Record<Expression, string> = {
  open: "/images/memoji/portrait-hq.png",
  blink: "/images/memoji/portrait-blink.png",
  wink: "/images/memoji/portrait-wink.png",
};

interface HeroMemojiProps {
  variant?: "hero" | "chat";
}

/** Animated avatar built from identity-matched frames of Thiha's Memoji. */
export function HeroMemoji({ variant = "hero" }: HeroMemojiProps) {
  const stageRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<number | null>(null);
  const reactionFrameRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blinkResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isWinkingRef = useRef(false);
  const lastReactionRef = useRef(0);
  const [expression, setExpression] = useState<Expression>("open");
  const [isReacting, setIsReacting] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!stage || !finePointer.matches || reducedMotion.matches) return;

    const current = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let previousTime = performance.now();

    const applyLook = () => {
      stage.style.setProperty("--look-x", `${current.x * 9}px`);
      stage.style.setProperty("--look-y", `${current.y * 7}px`);
      stage.style.setProperty("--image-x", `${current.x * 4.5}px`);
      stage.style.setProperty("--image-y", `${current.y * 3.5}px`);
      stage.style.setProperty("--tilt-x", `${current.y * -4.5}deg`);
      stage.style.setProperty("--tilt-y", `${current.x * 6.5}deg`);
    };

    const animateLook = (time: number) => {
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      const blend = 1 - Math.exp(-11 * delta);
      previousTime = time;
      current.x += (target.x - current.x) * blend;
      current.y += (target.y - current.y) * blend;
      applyLook();

      const settled =
        Math.abs(target.x - current.x) < 0.002 &&
        Math.abs(target.y - current.y) < 0.002;

      if (settled) {
        current.x = target.x;
        current.y = target.y;
        applyLook();
        frameRef.current = null;
        return;
      }

      frameRef.current = requestAnimationFrame(animateLook);
    };

    const moveTo = (x: number, y: number) => {
      target.x = x;
      target.y = y;
      if (frameRef.current !== null) return;
      previousTime = performance.now();
      frameRef.current = requestAnimationFrame(animateLook);
    };

    const resetLook = () => moveTo(0, 0);

    const followPointer = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const x = clamp((event.clientX - centerX) / (window.innerWidth * 0.42), -1, 1);
      const y = clamp((event.clientY - centerY) / (window.innerHeight * 0.42), -1, 1);
      moveTo(x, y);
    };

    window.addEventListener("pointermove", followPointer, { passive: true });
    window.addEventListener("blur", resetLook);
    document.documentElement.addEventListener("mouseleave", resetLook);

    return () => {
      window.removeEventListener("pointermove", followPointer);
      window.removeEventListener("blur", resetLook);
      document.documentElement.removeEventListener("mouseleave", resetLook);
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const playReaction = useCallback(() => {
    const now = performance.now();
    if (lastReactionRef.current > 0 && now - lastReactionRef.current < 420) return;
    lastReactionRef.current = now;

    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    if (reactionFrameRef.current !== null) {
      cancelAnimationFrame(reactionFrameRef.current);
    }

    isWinkingRef.current = true;
    setExpression("wink");
    setIsReacting(false);
    reactionFrameRef.current = requestAnimationFrame(() => {
      setIsReacting(true);
      reactionTimerRef.current = setTimeout(() => {
        isWinkingRef.current = false;
        setExpression("open");
        setIsReacting(false);
      }, 680);
      reactionFrameRef.current = null;
    });
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const scheduleBlink = () => {
      const delay = 2400 + Math.random() * 2800;

      blinkTimerRef.current = setTimeout(() => {
        if (isWinkingRef.current) {
          scheduleBlink();
          return;
        }

        setExpression("blink");
        blinkResetTimerRef.current = setTimeout(() => {
          if (!isWinkingRef.current) setExpression("open");
          scheduleBlink();
        }, 185);
      }, delay);
    };

    scheduleBlink();

    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current);
      if (blinkResetTimerRef.current) clearTimeout(blinkResetTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const reactToPageControl = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".hero-memoji-stage")) return;
      if (target.closest("button, a")) playReaction();
    };

    window.addEventListener("click", reactToPageControl);
    return () => window.removeEventListener("click", reactToPageControl);
  }, [playReaction]);

  useEffect(
    () => () => {
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      if (reactionFrameRef.current !== null) {
        cancelAnimationFrame(reactionFrameRef.current);
      }
    },
    [],
  );

  return (
    <button
      ref={stageRef}
      type="button"
      onClick={playReaction}
      aria-label="Play Memoji reaction"
      title="I blink, follow you, and react — click me"
      data-expression={expression}
      className={`hero-memoji-stage relative z-10 mx-auto block cursor-pointer rounded-[42%] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7C63E8]/30 ${
        variant === "chat"
          ? "h-56 w-56 sm:h-72 sm:w-72 lg:h-80 lg:w-80"
          : "h-[19rem] w-[19rem] sm:h-[25rem] sm:w-[25rem] lg:h-[29rem] lg:w-[29rem]"
      } ${isReacting ? "is-reacting" : ""}`}
    >
      <span className="hero-memoji-float block h-full w-full">
        <span className="hero-memoji-track relative block h-full w-full">
          <span className="hero-memoji-face relative block h-full w-full">
            {(Object.entries(expressionImages) as [Expression, string][]).map(
              ([name, src]) => (
                <Image
                  key={name}
                  src={src}
                  alt={name === "open" ? "Thiha Aung's animated iOS Memoji" : ""}
                  aria-hidden={name !== "open"}
                  fill
                  priority={name === "open"}
                  loading={name === "open" ? undefined : "eager"}
                  quality={100}
                  sizes={
                    variant === "chat"
                      ? "(max-width: 640px) 14rem, (max-width: 1024px) 18rem, 20rem"
                      : "(max-width: 640px) 19rem, (max-width: 1024px) 25rem, 29rem"
                  }
                  className={`hero-memoji-image hero-memoji-expression object-contain ${expression === name ? "is-visible" : ""}`}
                />
              ),
            )}
          </span>
        </span>
      </span>
    </button>
  );
}
