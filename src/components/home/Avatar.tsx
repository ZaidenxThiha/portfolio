"use client";

import { useEffect } from "react";
import { useReducedMotion } from "./motion";
import { sceneState } from "./scene-state";

/** Brings the 3D character to the slots on this page. Three.js loads after the page is usable. */
export function Avatar() {
  const still = useReducedMotion();

  useEffect(() => {
    let unmount: (() => void) | undefined;
    let cancelled = false;
    import("./render")
      .then(({ mountCharacter }) => {
        if (!cancelled) unmount = mountCharacter(still);
      })
      // Without WebGL the page simply has no figure.
      .catch((error) => console.warn("3D character unavailable", error));
    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [still]);

  return null;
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
      <Avatar />
      <AvatarSlot name="bust" className="absolute inset-x-0 top-3 h-[180%] cursor-pointer" />
    </div>
  );
}
