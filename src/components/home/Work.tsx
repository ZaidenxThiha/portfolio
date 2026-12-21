"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import type { RepoCard } from "@/lib/github";
import { PROJECTS } from "@/lib/portfolio";
import { Cover } from "./Covers";
import { InView, SectionHeading, clamp01 } from "./motion";

const pad = (n: number) => String(n).padStart(2, "0");

export function Work({ repos }: { repos: RepoCard[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  // Slides shrink and fade with their distance from the centre of the track.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = track.scrollLeft + track.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      Array.from(track.children).forEach((child, i) => {
        const slide = child as HTMLElement;
        const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
        slide.style.setProperty("--away", clamp01(distance / slide.offsetWidth).toFixed(3));
        if (distance < best) {
          best = distance;
          nearest = i;
        }
      });
      setIndex(nearest);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    queue();
    track.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  function go(to: number) {
    const track = trackRef.current;
    const slide = track?.children[to] as HTMLElement | undefined;
    if (!track || !slide) return;
    track.scrollTo({
      left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <section id="work" className="hp-sheet hp-work">
      <div className="hp-wrap">
        <SectionHeading tag="Selected" title="Work" />
      </div>

      <div ref={trackRef} className="hp-track" role="region" aria-label="Projects" tabIndex={0}>
        {PROJECTS.map((project, i) => (
          <article key={project.title} className="hp-slide" data-current={i === index}>
            <Cover index={i} />
            <div className="hp-slide-body">
              {project.meta && <p className="hp-meta">{project.meta}</p>}
              <h3>{project.title}</h3>
              <ul>
                {project.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {project.tags && <p className="hp-stack">{project.tags.join(", ")}</p>}
              {(project.repo || project.demo) && (
                <div className="hp-slide-links">
                  {project.repo && (
                    <a href={project.repo} target="_blank" rel="noopener noreferrer">
                      <GithubIcon className="h-4 w-4" /> View code
                    </a>
                  )}
                  {project.demo && (
                    <a href={project.demo} target="_blank" rel="noopener noreferrer">
                      <ArrowUpRight size={16} /> Live demo
                    </a>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      <div className="hp-pager">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous project">
          <ArrowLeft size={20} />
        </button>
        <span aria-live="polite">
          {pad(index + 1)}
          <i style={{ ["--at" as string]: (index + 1) / PROJECTS.length }} />
          {pad(PROJECTS.length)}
        </span>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === PROJECTS.length - 1}
          aria-label="Next project"
        >
          <ArrowRight size={20} />
        </button>
      </div>

      {repos.length > 0 && (
        <InView className="hp-wrap hp-repos">
          <h3>More on GitHub</h3>
          {repos.map((repo) => (
            <a key={repo.name} href={repo.url} target="_blank" rel="noopener noreferrer">
              <strong>{repo.title}</strong>
              <span>{repo.description}</span>
              <ArrowUpRight size={20} aria-hidden="true" />
            </a>
          ))}
        </InView>
      )}
    </section>
  );
}
