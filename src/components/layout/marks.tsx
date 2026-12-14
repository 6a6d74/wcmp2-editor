import type { SectionState } from '../../utils/sectionStatus';
import { GRADES, gradeFor } from '../../utils/grades';
import { useActiveTheme } from '../../hooks/useTheme';

const ASCII_MARK: Record<SectionState, string> = {
  complete: '[x]',
  partial: '[~]',
  empty: '[ ]',
  issue: '[!]',
};

/** Grade scale as text, e.g. [#######.....] 58% */
function AsciiGradeScale({ percentage }: { percentage: number }) {
  const cells = 14;
  const filled = Math.round((Math.min(100, Math.max(0, percentage)) / 100) * cells);
  const current = gradeFor(percentage);
  return (
    <div aria-hidden="true" className="font-mono text-xs leading-tight text-gray-600 whitespace-pre">
      <div>[{'#'.repeat(filled)}{'.'.repeat(cells - filled)}]</div>
      <div className="mt-1">
        {' '}
        {GRADES.map(g => (g.grade === current ? `>${g.grade}<` : ` ${g.grade} `)).join('')}
      </div>
    </div>
  );
}

/** Grade scale F→A with the current position marked. */
export function GradeScale({ percentage }: { percentage: number }) {
  const theme = useActiveTheme();
  if (theme === 'ascii') return <AsciiGradeScale percentage={percentage} />;
  const current = gradeFor(percentage);
  return (
    <div className="flex items-end gap-0.5" aria-hidden="true">
      {GRADES.map(g => {
        const on = g.grade === current;
        return (
          <div key={g.grade} className="flex-1 flex flex-col items-center gap-1.5">
            <div className={`w-full h-2 rounded-sm ${g.cell} ${g.grade === 'F' ? 'ring-1 ring-inset ring-blue-200' : ''}`} />
            <span
              className={`text-[11px] leading-none rounded-sm px-1 py-0.5 ${
                on ? 'font-bold bg-ink text-white' : 'text-gray-500'
              }`}
            >
              {g.grade}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Small station-plot style marker for a section's state. */
export function StateMark({ state, required, size = 14 }: { state: SectionState; required: boolean; size?: number }) {
  const theme = useActiveTheme();
  if (theme === 'ascii') {
    const mark = state === 'empty' && !required ? '( )' : ASCII_MARK[state];
    return (
      <span
        aria-hidden="true"
        className={`shrink-0 font-mono leading-none whitespace-pre ${state === 'issue' ? 'text-red-600' : state === 'empty' ? 'text-gray-500' : 'text-ink'}`}
        style={{ fontSize: Math.max(11, size - 1) }}
      >
        {mark}
      </span>
    );
  }
  const r = 5.25;
  const c = 7;
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      {state === 'complete' && <circle cx={c} cy={c} r={r + 0.75} className="fill-blue-600" />}
      {state === 'partial' && (
        <>
          <circle cx={c} cy={c} r={r} className="fill-white stroke-blue-600" strokeWidth={1.5} />
          <path d={`M${c} ${c - r} A${r} ${r} 0 0 1 ${c} ${c + r} Z`} className="fill-blue-600" />
        </>
      )}
      {state === 'empty' && (
        <circle
          cx={c} cy={c} r={r}
          className={`fill-white ${required ? 'stroke-gray-500' : 'stroke-gray-300'}`}
          strokeWidth={1.5}
          strokeDasharray={required ? undefined : '2.2 2'}
        />
      )}
      {state === 'issue' && (
        <path d="M7 0.75 L13.25 7 L7 13.25 L0.75 7 Z" className="fill-red-600" />
      )}
    </svg>
  );
}
