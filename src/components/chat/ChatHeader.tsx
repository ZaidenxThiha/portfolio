import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AvatarBust } from "@/components/home/Avatar";

/** Chat top bar with the same transparent, 3D character as the portfolio. */
export function ChatHeader() {
  return (
    <header className="relative shrink-0 px-4 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-white/65 relative z-10 px-3.5 py-2.5 text-sm font-semibold text-neutral-700 shadow-sm backdrop-blur-xl transition-colors hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/15"
        >
          <ArrowLeft className="h-4 w-4" />
          Portfolio
        </Link>
        <span className="text-sm font-semibold text-neutral-500">
          Ask Thiha
        </span>
      </div>
      <div className="-mt-6 border-b border-neutral-200">
        <AvatarBust className="max-h-[26svh]" />
      </div>
    </header>
  );
}
