"use client";

import { useEffect, useRef } from "react";
import "./jelly.css";

const STRANDS = [-21, -7, 7, 21];
const JOINTS = 7;
/** Things he may swim over but should not rest on. */
const CONTENT = "a, button, input, h1, h2, h3, h4, p, li, nav, article, .hp-levels, .hp-stack, [data-avatar]";

/**
 * A small jellyfish made of network lines. He swims in pulses to random empty spots
 * on the screen, rests a while, and darts away from the mouse. He never takes clicks.
 */
export function Jelly() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bell = svg.querySelector<SVGGElement>(".jelly-bell")!;
    const eyes = svg.querySelector<SVGGElement>(".jelly-eyes")!;
    const lines = Array.from(svg.querySelectorAll<SVGPathElement>("path[data-strand]"));
    const nodes = Array.from(svg.querySelectorAll<SVGCircleElement>("circle[data-strand]"));

    const size = svg.clientWidth;
    const at = { x: window.innerWidth + size, y: window.innerHeight * 0.3 };
    const speed = { x: 0, y: 0 };
    const trail = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };
    let restUntil = 0;
    let beat = 0;
    let checkAt = 0;
    let blinkAt = 2000;
    let last = performance.now();
    let frame = 0;
    let mouse: { x: number; y: number } | null = null;

    const isEmpty = (x: number, y: number) =>
      [[0, 0], [-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.6]].every(([dx, dy]) => {
        const under = document.elementFromPoint(x + dx * size, y + dy * size);
        return !!under && !under.closest(CONTENT);
      });

    const pickGoal = () => {
      for (let tries = 0; tries < 14; tries++) {
        goal = {
          x: size + Math.random() * (window.innerWidth - size * 2),
          y: size * 1.3 + Math.random() * (window.innerHeight - size * 3),
        };
        const far = Math.hypot(goal.x - at.x, goal.y - at.y) > size * 2;
        if (far && isEmpty(goal.x, goal.y)) return;
      }
      // Nowhere free: wait at the right edge, mostly out of the way.
      goal.x = window.innerWidth - size * 0.35;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      let dx = goal.x - at.x;
      let dy = goal.y - at.y;
      const distance = Math.hypot(dx, dy);
      if (restUntil && now >= restUntil) {
        restUntil = 0;
        pickGoal();
      }
      // Over text he fades, and if the page scrolled text under him he moves on.
      if (now > checkAt) {
        checkAt = now + 250;
        const clear = isEmpty(at.x, at.y);
        svg.style.opacity = clear ? "1" : "0.3";
        if (!clear && restUntil) restUntil = now;
      }
      const resting = restUntil > 0;
      if (!resting && distance < size * 0.4) {
        restUntil = now + 2500 + Math.random() * 4000;
      }
      dx /= distance || 1;
      dy /= distance || 1;

      // Each beat squeezes the bell and gives one push.
      beat += dt * (resting ? 2.2 : 4.6);
      const squeeze = Math.max(Math.sin(beat), 0) ** 2;
      const push = resting ? 0 : (30 + squeeze * 190) * (size / 72);
      speed.x += dx * push * dt * 2;
      speed.y += dy * push * dt * 2;
      if (mouse) {
        const mx = at.x - mouse.x;
        const my = at.y - mouse.y;
        const gap = Math.hypot(mx, my) || 1;
        const fright = Math.max(1 - gap / (size * 1.9), 0) * 2600 * dt;
        speed.x += (mx / gap) * fright;
        speed.y += (my / gap) * fright;
      }
      const drag = Math.exp(-1.7 * dt);
      speed.x *= drag;
      speed.y *= drag;
      at.x += speed.x * dt;
      at.y = Math.min(Math.max(at.y + speed.y * dt, size * 0.7), window.innerHeight - size);

      const follow = 1 - Math.exp(-4 * dt);
      trail.x += (speed.x - trail.x) * follow;
      trail.y += (speed.y - trail.y) * follow;
      const tilt = Math.max(Math.min(speed.x * 0.22, 32), -32);
      const bob = Math.sin(now / 900) * 5;
      svg.style.transform =
        `translate3d(${at.x - size / 2}px, ${at.y - size / 2 + bob}px, 0) rotate(${tilt}deg)`;
      bell.style.transform = `scale(${1 - squeeze * 0.13}, ${1 + squeeze * 0.12})`;

      if (now > blinkAt + 140) blinkAt = now + 2200 + Math.random() * 3000;
      const look = Math.max(Math.min(speed.x * 0.05, 3), -3);
      eyes.style.transform = `translateX(${look}px) scaleY(${now > blinkAt ? 0.12 : 1})`;

      STRANDS.forEach((start, s) => {
        let path = `M${start} 6`;
        for (let j = 1; j <= JOINTS; j++) {
          const down = j / JOINTS;
          const sway = Math.sin(now / 420 - j * 0.75 + s * 1.1) * 5 * down;
          const x = start * (1 + down * 0.35 - squeeze * 0.3) + sway - trail.x * 0.12 * down * down;
          const y = 6 + down * (36 + (s % 2) * 9) - Math.max(trail.y, -60) * 0.12 * down;
          path += `L${x.toFixed(1)} ${y.toFixed(1)}`;
          if (j === 4 || j === JOINTS) {
            const node = nodes[s * 2 + Number(j === JOINTS)];
            node.setAttribute("cx", x.toFixed(1));
            node.setAttribute("cy", y.toFixed(1));
          }
        }
        lines[s].setAttribute("d", path);
        lines[s + STRANDS.length].setAttribute("d", path);
      });
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    };
    const onLeave = () => {
      mouse = null;
    };

    pickGoal();
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <svg ref={ref} className="jelly" viewBox="-40 -40 80 80" aria-hidden="true">
      {["jelly-halo", "jelly-line"].map((name) =>
        STRANDS.map((x) => (
          <path key={name + x} data-strand="" className={name} d={`M${x} 6L${x * 1.3} 46`} />
        )),
      )}
      {STRANDS.flatMap((x) => [
        <circle key={`${x}a`} data-strand="" className="jelly-node" cx={x * 1.15} cy={28} r={2.6} />,
        <circle key={`${x}b`} data-strand="" className="jelly-node" cx={x * 1.3} cy={46} r={4} />,
      ])}
      <g className="jelly-bell">
        <path
          className="jelly-body"
          d="M-31 6C-33 -20 -18 -34 0 -34S33 -20 31 6C27 12 20 12 15.5 7C11 12 5 12 0 7C-5 12 -11 12 -15.5 7C-20 12 -27 12 -31 6Z"
        />
        <path className="jelly-shine" d="M-20 -12C-18 -20 -12 -25 -5 -27" />
        <g className="jelly-eyes">
          <circle cx={-9} cy={-9} r={3.6} />
          <circle cx={9} cy={-9} r={3.6} />
        </g>
        <path className="jelly-smile" d="M-4 -2.5Q0 1 4 -2.5" />
      </g>
    </svg>
  );
}
