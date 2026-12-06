interface BinkoLogoProps {
  size?: number;
  withWordmark?: boolean;
  showVpnBadge?: boolean;
}

export default function BinkoLogo({
  size = 32,
  withWordmark = false,
  showVpnBadge = false,
}: BinkoLogoProps) {
  const mark = (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className="block shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {/* Chamfered obsidian square */}
      <path
        d="M6.5 1.25H25.5L30.75 6.5V25.5L25.5 30.75H6.5L1.25 25.5V6.5L6.5 1.25Z"
        fill="#111114"
        stroke="#27272A"
        strokeWidth="1.5"
      />
      {/* Two crisp angled parallel chevrons forming an abstract "B" tunnel */}
      <path
        d="M8.5 9.25H16.25L20.5 12.75L16.25 15.25H8.5"
        stroke="#F4F4F5"
        strokeWidth="2.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M8.5 16.75H16.25L20.5 19.25L16.25 22.75H8.5"
        stroke="#F4F4F5"
        strokeWidth="2.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <line
        x1="8.5"
        y1="8.25"
        x2="8.5"
        y2="23.75"
        stroke="#F4F4F5"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      {/* Solid emerald signal node at the right apex */}
      <circle cx="24" cy="16" r="2.6" fill="#10B981" />
    </svg>
  );

  if (!withWordmark) {
    return mark;
  }

  return (
    <span className="inline-flex items-center gap-2.5">
      {mark}
      <span className="font-display text-lg font-bold uppercase leading-none tracking-[0.08em] text-[var(--text-primary)]">
        BINKO
      </span>
      {showVpnBadge && (
        <span className="rounded border border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-tight tracking-[0.06em] text-[var(--accent)]">
          VPN
        </span>
      )}
    </span>
  );
}
