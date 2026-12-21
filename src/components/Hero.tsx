/** Primary portfolio introduction. */
export function Hero() {
  return (
    <div className="text-center lg:text-left">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/60 px-3.5 py-2 text-xs font-semibold text-neutral-700 shadow-sm backdrop-blur-xl">
        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.12)]" />
        Open to AI &amp; data opportunities
      </div>
      <p className="text-base font-semibold text-neutral-600 sm:text-lg">Hey, I&apos;m Thiha</p>
      <h1 className="mt-2 text-[clamp(2.35rem,11vw,5.5rem)] leading-[0.98] font-bold tracking-[-0.06em] text-balance">
        AI Engineer
        <span className="mt-2 block pb-[0.08em] bg-gradient-to-r from-[#0171E3] via-[#6956d8] to-[#b44f95] bg-clip-text text-transparent">
          &amp; Data Analyst
        </span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg lg:mx-0">
        I turn messy data and real-world problems into practical machine-learning tools,
        dashboards, and dependable software.
      </p>
    </div>
  );
}
