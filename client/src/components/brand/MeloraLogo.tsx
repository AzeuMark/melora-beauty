interface MeloraMonogramProps {
  className?: string;
  size?: number;
  inverted?: boolean;
}

/**
 * True vector monogram emblem for MÉLORA Beauty:
 * Bespoke high-contrast serif M with signature champagne acute accent motif.
 */
export function MeloraMonogram({
  className = '',
  size = 38,
  inverted = false,
}: MeloraMonogramProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill={inverted ? 'rgba(250,247,242,0.08)' : 'var(--paper)'}
        stroke="var(--gold)"
        strokeWidth="2"
      />
      <rect
        x="7"
        y="7"
        width="50"
        height="50"
        rx="10"
        fill="none"
        stroke="var(--gold)"
        strokeOpacity="0.4"
        strokeWidth="0.9"
      />
      <path
        d="M36.5 14.5 L42.5 10.2"
        stroke="var(--gold)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M15.5 47.5 V45.8 C18.1 45.5 19.1 44.3 19.1 41.4 V23.2 C19.1 20.5 18.1 19.5 15.5 19.2 V17.5 H23.8 L32.2 38.6 L40.4 17.5 H48.5 V19.2 C45.9 19.5 44.9 20.5 44.9 23.2 V41.4 C44.9 44.3 45.9 45.5 48.5 45.8 V47.5 H37.8 V45.8 C40.4 45.5 41.3 44.3 41.3 41.4 V22.4 L31.7 46.8 H30.7 L21.4 22.8 V41.4 C21.4 44.3 22.4 45.5 25.1 45.8 V47.5 Z"
        fill={inverted ? 'var(--footer-text)' : 'var(--ink)'}
      />
    </svg>
  );
}

interface MeloraWordmarkProps {
  showMonogram?: boolean;
  inverted?: boolean;
  compact?: boolean;
  align?: 'left' | 'center';
  className?: string;
}

export function MeloraLogo({
  showMonogram = true,
  inverted = false,
  compact = false,
  align = 'left',
  className = '',
}: MeloraWordmarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {showMonogram && (
        <MeloraMonogram
          size={compact ? 34 : 40}
          inverted={inverted}
        />
      )}
      <span className={`${align === 'center' ? 'text-center' : 'text-left'} leading-none`}>
        <span
          className={`wordmark block ${
            compact ? '!text-[20px] sm:!text-[28px]' : ''
          } ${inverted ? 'text-[var(--footer-text)]' : 'text-[var(--ink)]'}`}
        >
          MÉLORA
        </span>{' '}
        <span
          className={`wordmark-sub ${
            inverted ? 'text-[var(--rose)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          BEAUTY
        </span>
      </span>
    </span>
  );
}
