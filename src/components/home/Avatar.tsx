"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "./motion";
import { sceneState } from "./scene-state";

/** Canvas for the 3D character: page-wide by default. Three.js loads after the page is usable. */
export function Avatar({ className = "hp-avatar" }: { className?: string }) {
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

  return <canvas ref={ref} className={className} aria-hidden="true" />;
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

/** Head and shoulders of the same character, for pages without the full scene. */
export function AvatarBust({ className = "" }: { className?: string }) {
  return (
    <div className={`relative mx-auto h-60 w-96 max-w-full overflow-hidden ${className}`}>
      <Avatar className="absolute inset-0 h-full w-full" />
      <AvatarSlot name="bust" className="absolute inset-x-0 top-3 h-[27rem] cursor-pointer" />
    </div>
  );
}
