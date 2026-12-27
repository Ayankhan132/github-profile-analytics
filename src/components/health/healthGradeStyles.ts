import type { HealthGrade } from '../../types/github';

export function getGradeColorVar(grade: HealthGrade): string {
  switch (grade) {
    case 'A+':
      return 'var(--grade-a-plus)';
    case 'A':
      return 'var(--grade-a)';
    case 'B':
      return 'var(--grade-b)';
    case 'C':
      return 'var(--grade-c)';
    case 'D':
      return 'var(--grade-d)';
    case 'F':
      return 'var(--grade-f)';
  }
}
