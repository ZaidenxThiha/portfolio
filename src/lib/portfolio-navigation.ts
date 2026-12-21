import { BriefcaseBusiness, Layers3, UserRound } from "lucide-react";

export const PORTFOLIO_SECTIONS = [
  { label: "About", icon: UserRound, color: "#329696" },
  { label: "Work", icon: BriefcaseBusiness, color: "#3E9858" },
  { label: "Skills", icon: Layers3, color: "#856ED9" },
] as const;

export type PortfolioSection = (typeof PORTFOLIO_SECTIONS)[number]["label"];
