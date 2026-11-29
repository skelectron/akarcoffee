/** Coffee bean growing roots — the Akar mark. */
export function BeanMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 76" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <ellipse cx="32" cy="25" rx="15" ry="20" />
      <path d="M32 6c-7 7 7 13 0 19s7 12 0 19" />
      <path d="M32 45v8M32 53c-3 5-9 7-14 8M32 53c3 5 9 7 14 8M32 56v14M24 59c-2 4-2 8-6 11M40 59c2 4 2 8 6 11" />
    </svg>
  );
}

/** Full "AKAR COFFEE" wordmark. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-bark ${className}`}>
      <BeanMark className="h-8 w-7 shrink-0 text-ochre sm:h-10 sm:w-9" />
      <span className="flex flex-col leading-none">
        <span className="whitespace-nowrap font-logo text-base tracking-wide sm:text-xl">Akar</span>
        <span className="mt-0.5 text-[9px] uppercase tracking-[0.42em] text-muted sm:text-[10px]">Coffee</span>
      </span>
    </span>
  );
}
