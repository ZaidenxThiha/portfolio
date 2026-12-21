"use client";

import { useEffect, useRef, useState } from "react";

const LINKS = [
  { id: "profile", label: "Profile" },
  { id: "work", label: "Work" },
  { id: "journey", label: "Journey" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

/** Glass pill that follows the page; the gradient marker slides to the current section. */
export function SiteNav() {
  const [active, setActive] = useState<string | null>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current: string | null = null;
      for (const { id } of LINKS) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight * 0.45) current = id;
      }
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      setActive(atEnd ? "contact" : current);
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

  useEffect(() => {
    const place = () => {
      const marker = markerRef.current;
      const link = active ? linkRefs.current[active] : null;
      if (!marker) return;
      marker.style.opacity = link ? "1" : "0";
      if (!link) return;
      marker.style.width = `${link.offsetWidth}px`;
      marker.style.transform = `translateX(${link.offsetLeft}px)`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active]);

  return (
    <nav aria-label="Primary" className="hp-nav">
      <span ref={markerRef} className="hp-nav-marker" aria-hidden="true" />
      {LINKS.map(({ id, label }) => (
        <a
          key={id}
          ref={(el) => {
            linkRefs.current[id] = el;
          }}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
