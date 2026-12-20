/** LUMENARK emblem: a luminous arch holding a compass star, in warm gold. */
export function Emblem({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="LUMENARK" fill="none">
      <defs>
        <linearGradient id="lmk-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--glow)" />
          <stop offset="1" stopColor="var(--gold)" />
        </linearGradient>
      </defs>
      <path d="M10 56V32a22 22 0 0 1 44 0v24" stroke="url(#lmk-g)" strokeWidth="4" strokeLinecap="round" />
      <path d="M17 56V33a15 15 0 0 1 30 0v23" stroke="url(#lmk-g)" strokeWidth="1.5" strokeOpacity=".55" strokeLinecap="round" />
      <path d="M32 15l4.2 12.8L49 32l-12.8 4.2L32 49l-4.2-12.8L15 32l12.8-4.2z" fill="url(#lmk-g)" />
      <circle cx="32" cy="32" r="3" fill="var(--bg)" />
      <path d="M6 56h52" stroke="url(#lmk-g)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
