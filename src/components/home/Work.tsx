"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { GithubIcon } from "@/components/icons";
import type { RepoCard } from "@/lib/github";
import { PROJECTS } from "@/lib/portfolio";
import { Cover } from "./Covers";
import { SortHeading } from "./motion";

const COUNT = PROJECTS.length;
/** Short names for the index, in the same order as PROJECTS. */
const CELLS = ["Dropout alerts", "School system", "EDUbridge POS", "Elevator control"];

/**
 * Projects wait in a queue. Next takes the front card off and sends it to the
 * back; Previous brings the back card to the front.
 */
export function Work({ repos }: { repos: RepoCard[] }) {
  const [front, setFront] = useState(0);
  const [open, setOpen] = useState(false);
  const [moved, setMoved] = useState<{ card: number; way: "back" | "front" } | null>(null);

  function show(card: number) {
    setFront(card);
    setOpen(false);
  }
  function next() {
    setMoved({ card: front, way: "back" });
    show((front + 1) % COUNT);
  }
  function previous() {
    const card = (front - 1 + COUNT) % COUNT;
    setMoved({ card, way: "front" });
    show(card);
  }

  return (
    <section id="work" className="hp-sheet hp-work">
      <div className="hp-wrap">
        <SortHeading>Selected work</SortHeading>

        <div className="hp-projects">
          <div className="hp-cells" role="group" aria-label="Choose a project">
            {PROJECTS.map((project, i) => (
              <button
                key={project.title}
                type="button"
                aria-pressed={i === front}
                onClick={() => {
                  setMoved(null);
                  show(i);
                }}
              >
                {CELLS[i] ?? project.title}
              </button>
            ))}
          </div>

          <div className="hp-queue">
            {PROJECTS.map((project, i) => {
              const place = (i - front + COUNT) % COUNT;
              return (
                <article
                  key={project.title}
                  className={`hp-card ${moved?.card === i ? `is-to-${moved.way}` : ""}`}
                  data-current={place === 0}
                  inert={place !== 0}
                  style={{ ["--place" as string]: place, zIndex: COUNT - place }}
                >
                  <Cover index={i} />
                  <div className="hp-card-body">
                    <h3>{project.title}</h3>
                    {project.meta && <p className="hp-meta">{project.meta}</p>}
                    <p className="hp-summary">{project.points[0]}</p>
                    {project.points.length > 1 && place === 0 && open && (
                      <ul id="project-details">
                        {project.points.slice(1).map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    )}
                    {project.tags && <p className="hp-stack">{project.tags.join(", ")}</p>}
                    <div className="hp-card-links">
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
                      {project.points.length > 1 && (
                        <button
                          type="button"
                          aria-expanded={place === 0 && open}
                          aria-controls="project-details"
                          onClick={() => setOpen(!open)}
                        >
                          {place === 0 && open ? "Show less" : "Read more"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hp-pager">
            <button type="button" onClick={previous} aria-label="Previous project">
              <ArrowLeft size={20} />
            </button>
            <span aria-live="polite">
              {front + 1} of {COUNT}
            </span>
            <button type="button" onClick={next} aria-label="Next project">
              <ArrowRight size={20} />
            </button>
          </div>
        </div>

        {repos.length > 0 && (
          <div className="hp-repos">
            <h3>More on GitHub</h3>
            {repos.map((repo) => (
              <a key={repo.name} href={repo.url} target="_blank" rel="noopener noreferrer">
                <strong>{repo.title}</strong>
                <span>{repo.description}</span>
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
