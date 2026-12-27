/** Redrawn from the owner's logo, because the original file is only 270 pixels wide. */
export const Logo = () => (
  <span className="flex items-center gap-2.5">
    <svg viewBox="0 0 48 44" className="h-9 w-auto" aria-hidden="true">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a4ecff" /><stop offset="1" stopColor="#2b62e8" /></linearGradient></defs>
      <circle cx="20" cy="24" r="17" fill="url(#lg)" />
      <path d="M4 30C16 35 28 28 35 15" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M46 5.5c-.7-1-2.2-1-3.2-.3l-3.7 2.5-7.3-2-1.4 1 5.6 3.5-3.3 2.3-2.3-.6-1 .7 3 2.1 1 3.5 1-.7.2-2.4 3.3-2.2 1.4 6.5 1.4-1 .6-7.5 3.7-2.5c1-.7 1.7-2 1-2.9Z" fill="var(--color-frost)" />
    </svg>
    <span className="display text-xl">Trip Quickly</span>
  </span>
);
