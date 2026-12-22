"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "./motion";

const SEARCH_MS = 750;
const PATH_MS = 450;

/**
 * A grid with walls. A breadth-first search spreads from the start cell to
 * wherever the pointer is, then the shortest path is drawn.
 */
export function PathGrid({ start, end }: { start: [number, number]; end: [number, number] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [startX, startY] = start;
  const [endX, endY] = end;

  useEffect(() => {
    const canvas = ref.current;
    const area = canvas?.parentElement;
    const host = canvas?.closest("section");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !area || !host || !ctx) return;

    const css = getComputedStyle(canvas);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const wallColor = color("--blue-deep");
    const seenColor = color("--sky");
    const pathColor = color("--path");

    let size = 44;
    let cols = 0;
    let rows = 0;
    let walls: boolean[] = [];
    let from = 0;
    let goal = -1;
    let seen: number[] = [];
    let path: number[] = [];
    let began = 0;
    let frame = 0;

    const cellAt = (x: number, y: number) =>
      Math.min(Math.max(Math.floor(y / size), 0), rows - 1) * cols +
      Math.min(Math.max(Math.floor(x / size), 0), cols - 1);

    const search = (target: number) => {
      const cameFrom = new Int32Array(cols * rows).fill(-1);
      cameFrom[from] = from;
      const queue = [from];
      let nearest = from;
      let best = Infinity;
      for (let head = 0; head < queue.length; head++) {
        const cell = queue[head];
        const gap =
          Math.abs((cell % cols) - (target % cols)) +
          Math.abs(Math.floor(cell / cols) - Math.floor(target / cols));
        if (gap < best) {
          best = gap;
          nearest = cell;
        }
        if (cell === target) break;
        const x = cell % cols;
        for (const next of [cell - cols, x < cols - 1 ? cell + 1 : -1, cell + cols, x > 0 ? cell - 1 : -1]) {
          if (next < 0 || next >= walls.length || walls[next] || cameFrom[next] !== -1) continue;
          cameFrom[next] = cell;
          queue.push(next);
        }
      }
      seen = queue;
      path = [nearest];
      while (path[0] !== from) path.unshift(cameFrom[path[0]]);
    };

    const draw = (now: number) => {
      frame = 0;
      const age = reduced ? Infinity : now - began;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const gap = 3;
      ctx.fillStyle = wallColor;
      walls.forEach((wall, i) => {
        if (!wall) return;
        ctx.beginPath();
        ctx.roundRect((i % cols) * size + gap, Math.floor(i / cols) * size + gap, size - gap * 2, size - gap * 2, 7);
        ctx.fill();
      });
      ctx.fillStyle = seenColor;
      seen.forEach((cell, i) => {
        const cellAge = age - (i / seen.length) * SEARCH_MS;
        if (cellAge < 0) return;
        const grow = Math.min(cellAge / 160, 1);
        ctx.globalAlpha = 0.1 + 0.4 * Math.max(1 - cellAge / 900, 0);
        const side = (size - gap * 2) * grow;
        ctx.beginPath();
        ctx.roundRect(((cell % cols) + 0.5) * size - side / 2, (Math.floor(cell / cols) + 0.5) * size - side / 2, side, side, 7 * grow);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      const drawn = Math.min(Math.max((age - SEARCH_MS) / PATH_MS, 0), 1) * (path.length - 1);
      if (path.length > 1 && drawn > 0) {
        const at = (i: number) => [((path[i] % cols) + 0.5) * size, (Math.floor(path[i] / cols) + 0.5) * size];
        ctx.beginPath();
        ctx.moveTo(...(at(0) as [number, number]));
        for (let i = 1; i <= Math.floor(drawn); i++) ctx.lineTo(...(at(i) as [number, number]));
        const whole = Math.floor(drawn);
        let [x, y] = at(whole);
        if (whole < path.length - 1) {
          const [nx, ny] = at(whole + 1);
          x += (nx - x) * (drawn - whole);
          y += (ny - y) * (drawn - whole);
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = pathColor;
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.fillStyle = pathColor;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      if (age < SEARCH_MS + 1000) frame = requestAnimationFrame(draw);
    };

    const run = (target: number) => {
      if (target === goal) return;
      goal = target;
      search(target);
      began = performance.now();
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const { width, height } = area.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      cols = Math.max(Math.round(width / 46), 4);
      size = width / cols;
      rows = Math.ceil(height / size);
      from = cellAt(width * startX, height * startY);
      const first = cellAt(width * endX, height * endY);
      // Deal walls until the first search can reach its goal and most of the grid is open.
      let seed = 20231;
      for (let deal = 0; deal < 60; deal++) {
        walls = Array.from({ length: cols * rows }, () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647 < 0.24;
        });
        walls[from] = false;
        walls[first] = false;
        search(-1);
        const open = walls.filter((wall) => !wall).length;
        if (seen.includes(first) && seen.length > open * 0.9) break;
      }
      goal = -1;
      run(first);
    };

    const onPointer = (event: PointerEvent | MouseEvent) => {
      if (event instanceof PointerEvent && event.type === "pointermove" && (event.pointerType !== "mouse" || performance.now() - began < 420)) return;
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return;
      run(cellAt(x, y));
    };

    const observer = new ResizeObserver(resize);
    observer.observe(area);
    if (!reduced) {
      host.addEventListener("pointermove", onPointer, { passive: true });
      host.addEventListener("click", onPointer);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener("pointermove", onPointer);
      host.removeEventListener("click", onPointer);
    };
  }, [reduced, startX, startY, endX, endY]);

  return <canvas ref={ref} className="hp-path" aria-hidden="true" />;
}
