import type { HealthGrade } from '../../types/github';
import { getGradeColorVar } from './healthGradeStyles';

export interface HealthBadgeProps {
  score: number;
  grade: HealthGrade;
  title?: string;
  size?: 'sm' | 'md';
}

export function HealthBadge({
  score,
  grade,
  title,
  size = 'sm',
}: HealthBadgeProps) {
  const color = getGradeColorVar(grade);

  return (
    <span
      title={title ?? `Health score ${score}/100 (Grade ${grade})`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border font-mono-data font-semibold tabular-nums whitespace-nowrap ${
        size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{
        color,
        borderColor: `color-mix(in srgb, ${color} 40%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)`,
      }}
    >
      <span>{grade}</span>
      <span aria-hidden="true" className="opacity-60">
        ·
      </span>
      <span>{Math.round(score)}</span>
    </span>
  );
}
