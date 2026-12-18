export function LearnFlyLogo({
  className = '',
  showWordmark = true,
  inverted = false,
}: {
  className?: string;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill={inverted ? '#FFFFFF' : '#4F46E5'} />
        <path
          d="M8.5 21.5L14.5 15.5L18.5 18.5L24 10.5"
          stroke={inverted ? '#4F46E5' : '#FFFFFF'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 10.5H24V15"
          stroke={inverted ? '#0284C7' : '#7DD3FC'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          LearnFly
        </span>
      )}
    </span>
  );
}
