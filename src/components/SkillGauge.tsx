import type { SkillLevel } from '../types/learnfly.ts';

export function SkillGauge({
  level,
  scorePercent,
  size = 'md',
}: {
  level: SkillLevel;
  scorePercent: number;
  size?: 'sm' | 'md';
}) {
  const tierIndex = level === 'Beginner' ? 1 : level === 'Intermediate' ? 2 : 3;
  const clamped = Math.max(0, Math.min(100, Math.round(scorePercent)));
  const radius = size === 'sm' ? 28 : 44;
  const stroke = size === 'sm' ? 5 : 7;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    level === 'Beginner'
      ? '#0284C7'
      : level === 'Intermediate'
      ? '#4F46E5'
      : '#7C3AED';

  const dim = (radius + stroke) * 2;

  return (
    <div className="flex items-center gap-4">
      <div className="relative inline-flex items-center justify-center shrink-0">
        <svg width={dim} height={dim} className="-rotate-90">
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={stroke}
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx={radius + stroke}
            cy={radius + stroke}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <span
          className={`absolute font-mono font-semibold tabular-nums text-slate-900 dark:text-white ${
            size === 'sm' ? 'text-xs' : 'text-lg'
          }`}
        >
          {clamped}%
        </span>
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Detected Skill Level
        </p>
        <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {level}
        </p>
        <div className="flex items-center gap-1.5 mt-1.5" aria-label={`Tier ${tierIndex} of 3`}>
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-7 rounded-sm ${
                step <= tierIndex
                  ? level === 'Beginner'
                    ? 'bg-sky-600'
                    : level === 'Intermediate'
                    ? 'bg-indigo-600'
                    : 'bg-violet-600'
                  : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
