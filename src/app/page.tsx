import { Gabarito, Martian_Mono } from "next/font/google";
import { FluidCursor } from "@/components/FluidCursor";
import { Avatar } from "@/components/home/Avatar";
import { Contact } from "@/components/home/Contact";
import { HeroStage } from "@/components/home/HeroStage";
import { Journey } from "@/components/home/Journey";
import { SiteNav } from "@/components/home/SiteNav";
import { Skills } from "@/components/home/Skills";
import { Work } from "@/components/home/Work";
import { getFeaturedRepos } from "@/lib/github";
import "@/components/home/home.css";

const display = Gabarito({ variable: "--hp-display", subsets: ["latin"] });
const mono = Martian_Mono({ variable: "--hp-mono", subsets: ["latin"] });

export default async function Home() {
  const repos = await getFeaturedRepos();
  return (
    <main className={`hp ${display.variable} ${mono.variable}`}>
      <SiteNav />
      <div className="hp-fluid">
        <FluidCursor />
      </div>
      <Avatar />
      <HeroStage />
      <Work repos={repos} />
      <Journey />
      <Skills />
      <Contact />
    </main>
  );
}
