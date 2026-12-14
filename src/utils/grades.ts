import type { SectionState } from './sectionStatus';
import { gradeFromPct, type KpiSummary } from './kpiScorer';

type Grade = KpiSummary['grade'];

/** Grades as a single-hue cold-front ramp: deep blue is best, pale is weakest. */
export const GRADES: { grade: Grade; cell: string; chip: string }[] = [
  { grade: 'F', cell: 'bg-blue-50', chip: 'bg-white text-ink ring-1 ring-inset ring-blue-200' },
  { grade: 'E', cell: 'bg-blue-100', chip: 'bg-blue-100 text-ink' },
  { grade: 'D', cell: 'bg-blue-200', chip: 'bg-blue-200 text-ink' },
  { grade: 'C', cell: 'bg-blue-300', chip: 'bg-blue-300 text-ink' },
  { grade: 'B', cell: 'bg-blue-500', chip: 'bg-blue-600 text-on-accent' },
  { grade: 'A', cell: 'bg-blue-800', chip: 'bg-blue-800 text-on-accent' },
];

export function gradeChipClass(grade: string): string {
  return GRADES.find(g => g.grade === grade)?.chip ?? 'bg-gray-100 text-ink';
}

export const gradeFor = gradeFromPct;

export function stateLabel(state: SectionState, required: boolean): string {
  switch (state) {
    case 'complete': return 'Complete';
    case 'partial': return 'In progress';
    case 'issue': return 'Needs attention';
    default: return required ? 'Not started' : 'Optional';
  }
}

