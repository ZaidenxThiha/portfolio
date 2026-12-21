import type { Metadata } from "next";
import { FluidCursor } from "@/components/FluidCursor";
import { PortfolioShell } from "@/components/PortfolioShell";
import { getFeaturedRepos } from "@/lib/github";

export const metadata: Metadata = { robots: { index: false } };

/** The previous home page, kept as it was. */
export default async function Classic() {
  const repos = await getFeaturedRepos();
  return (
    <main className="relative flex min-h-screen flex-col">
      <FluidCursor />
      <PortfolioShell repos={repos} />
    </main>
  );
}
