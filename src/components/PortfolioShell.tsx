"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  ChevronDown,
  UserRound,
} from "lucide-react";
import { Hero } from "@/components/Hero";
import { AvatarBust } from "@/components/home/Avatar";
import { ChatInput } from "@/components/ChatInput";
import { Wordmark } from "@/components/Wordmark";
import { Reveal } from "@/components/Reveal";
import { Explorer } from "@/components/portfolio/Explorer";
import { Button } from "@/components/ui/button";
import type { RepoCard } from "@/lib/github";
import type { PortfolioSection } from "@/lib/portfolio-navigation";

export function PortfolioShell({ repos }: { repos: RepoCard[] }) {
  const [active, setActive] = useState<PortfolioSection>("About");

  function scrollTo(id: "explore" | "contact") {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
  }

  function showSection(section: PortfolioSection) {
    setActive(section);
    requestAnimationFrame(() => scrollTo("explore"));
  }

  return (
    <>
      <section className="relative flex min-h-[100svh] flex-col overflow-hidden px-4 pt-20 pb-14 sm:px-6 sm:pt-24 sm:pb-20 lg:justify-center lg:py-28">
        <Wordmark />
        <nav aria-label="Primary" className="absolute inset-x-0 top-0 z-20 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#top" className="text-sm font-bold tracking-tight text-neutral-900 sm:text-base">
            Thiha Aung<span className="text-[#0171E3]">.</span>
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="https://github.com/ZaidenxThiha"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-neutral-600 transition-colors hover:bg-white/60 hover:text-neutral-950 sm:inline-flex"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={() => scrollTo("contact")}
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-neutral-900/10 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neutral-900/20"
            >
              Let&apos;s talk <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </nav>

        <div id="top" className="relative z-10 mx-auto grid min-w-0 w-full max-w-6xl items-center gap-6 sm:gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
          <div className="order-2 min-w-0 animate-fade-up lg:order-1">
            <Hero />
            <div className="mt-7 flex flex-wrap justify-center gap-3 animate-fade-up [animation-delay:100ms] lg:justify-start">
              <Button
                type="button"
                size="lg"
                onClick={() => showSection("Work")}
                className="h-12 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white shadow-lg shadow-neutral-900/12 hover:bg-neutral-800"
              >
                <BriefcaseBusiness className="h-4 w-4" />
                View my work
                <ArrowDownRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => showSection("About")}
                className="h-12 rounded-full border-white/80 bg-white/55 px-5 text-sm font-semibold text-neutral-700 shadow-sm backdrop-blur-xl hover:bg-white/80"
              >
                <UserRound className="h-4 w-4" />
                About me
              </Button>
            </div>
            <div className="mt-6 animate-fade-up [animation-delay:180ms] sm:mt-7">
              <p className="mb-2.5 text-center text-xs font-medium tracking-wide text-neutral-500 lg:text-left">
                Or ask my portfolio assistant
              </p>
              <ChatInput />
            </div>
          </div>
          <div className="order-1 min-w-0 animate-fade-up [animation-delay:80ms] lg:order-2">
            <AvatarBust className="sm:h-80 sm:w-96" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => scrollTo("explore")}
          aria-label="Scroll to explore"
          className="absolute bottom-5 left-1/2 z-20 hidden -translate-x-1/2 rounded-full p-2 text-neutral-400 transition-colors hover:bg-white/60 hover:text-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:block"
        >
          <ChevronDown className="animate-bob h-7 w-7" />
        </button>
      </section>

      <section id="explore" className="relative z-10 border-t border-white/60 bg-white/35 px-4 pt-20 pb-28 backdrop-blur-sm sm:px-6">
        <Reveal className="mx-auto mb-10 max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Portfolio
          </h2>
          <p className="mt-3 text-neutral-500">
            A focused look at my background, work, and strengths.
          </p>
        </Reveal>
        <Reveal delay={100}>
          <Explorer active={active} onSelect={setActive} repos={repos} />
        </Reveal>
      </section>
    </>
  );
}
