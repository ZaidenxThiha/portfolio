"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "./motion";
import { sceneState } from "./scene-state";

/** Page-wide canvas for the 3D character. Three.js loads after the page is usable. */
export function Avatar() {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let unmount: (() => void) | undefined;
    let cancelled = false;
    import("./render")
      .then(({ mountCharacter }) => {
        if (cancelled) return;
        unmount = mountCharacter(canvas, still);
        canvas.dataset.ready = "";
      })
      // Without WebGL the page simply has no figure.
      .catch((error) => console.warn("3D character unavailable", error));
    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [still]);

  return <canvas ref={ref} className="hp-avatar" aria-hidden="true" />;
}

/** Marks a place for the character to stand. Clicking it makes him hop. */
export function AvatarSlot({ name, className }: { name: string; className: string }) {
  return (
    <div
      data-avatar={name}
      className={className}
      role="img"
      aria-label="Thiha as a 3D character: black hair, glasses, navy blazer"
      onClick={() => {
        sceneState.hop = performance.now();
      }}
    />
  );
}
