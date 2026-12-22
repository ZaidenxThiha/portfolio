import { Gabarito } from "next/font/google";
import { Jelly } from "@/components/Jelly";
import { Avatar } from "@/components/home/Avatar";
import { Contact } from "@/components/home/Contact";
import { DataStory } from "@/components/home/DataStory";
import { Hero } from "@/components/home/Hero";
import { Journey } from "@/components/home/Journey";
import { SiteNav } from "@/components/home/SiteNav";
import { Skills } from "@/components/home/Skills";
import { Work } from "@/components/home/Work";
import { getFeaturedRepos } from "@/lib/github";
import "@/components/home/home.css";

const display = Gabarito({ variable: "--hp-display", subsets: ["latin"] });

export default async function Home() {
  const repos = await getFeaturedRepos();
  return (
    <main className={`hp ${display.variable}`}>
      <SiteNav />
      <Avatar />
      <Jelly />
      <Hero />
      <DataStory />
      <Work repos={repos} />
      <Journey />
      <Skills />
      <Contact />
    </main>
  );
}
