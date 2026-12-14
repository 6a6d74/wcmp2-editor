import { useEffect, useRef } from 'react';
import type { KpiSummary } from '../../utils/kpiScorer';
import type { SectionInfo } from '../../utils/sectionStatus';
import { GradeScale, StateMark } from './marks';
import { gradeChipClass, stateLabel } from '../../utils/grades';
import { scrollToSection } from '../../utils/scroll';

interface SpineProps {
  sections: SectionInfo[];
  activeId: string;
  kpi: KpiSummary;
  onShowQuality: () => void;
}

function QualityBlock({ kpi, onShowQuality }: { kpi: KpiSummary; onShowQuality: () => void }) {
  return (
    <div className="px-5 pt-6 pb-5">
      <div className="text-sm font-semibold text-ink mb-3">Quality score</div>
      <div className="flex items-center gap-3 mb-4">
        <span
          className={`w-12 h-12 rounded-md flex items-center justify-center text-2xl font-bold ${gradeChipClass(kpi.grade)}`}
          aria-label={`Grade ${kpi.grade}`}
        >
          {kpi.grade}
        </span>
        <div className="leading-tight">
          <div className="text-xl font-semibold text-ink tabular-nums">{kpi.percentage}%</div>
          <div className="text-xs text-gray-500 tabular-nums">{kpi.totalScore} of {kpi.maxScore} points</div>
        </div>
      </div>
      <GradeScale percentage={kpi.percentage} />
      <button
        type="button"
        onClick={onShowQuality}
        className="xl:hidden mt-4 text-sm font-medium text-blue-700 hover:underline"
      >
        How to improve the score
      </button>
    </div>
  );
}

/** The record spine: section states down a single line, with the quality score on top. */
export function Sidebar({ sections, activeId, kpi, onShowQuality }: SpineProps) {
  return (
    <aside
      className="spine hidden md:flex flex-col sticky top-[68px] h-[calc(100vh-68px)] w-60 shrink-0 overflow-y-auto border-r border-gray-200"
      aria-label="Record outline"
    >
      <QualityBlock kpi={kpi} onShowQuality={onShowQuality} />

      <nav className="px-3 pb-6 border-t border-gray-200 pt-4" aria-label="Sections">
        <ol className="relative">
          {/* the spine itself */}
          <span aria-hidden="true" className="spine-line absolute left-[18px] top-4 bottom-4 w-px bg-gray-300" />
          {sections.map(s => {
            const active = s.id === activeId;
            return (
              <li key={s.id} className="relative">
                <button
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  aria-current={active ? 'location' : undefined}
                  className={`w-full flex items-start gap-3 rounded-md px-2.5 py-2 text-left transition-colors ${
                    active ? 'bg-white shadow-sheet' : 'hover:bg-white/60'
                  }`}
                >
                  <span className="mt-[3px] relative z-[1]">
                    <StateMark state={s.state} required={s.required} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-sm leading-snug ${active ? 'font-semibold text-ink' : 'text-gray-700'}`}>
                      {s.label}
                    </span>
                    <span className={`block text-xs leading-snug mt-0.5 ${s.state === 'issue' ? 'text-red-700' : 'text-gray-500'}`}>
                      {s.note ?? stateLabel(s.state, s.required)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}

/** Compact version of the spine for narrow screens. */
export function SpineStrip({ sections, activeId, kpi, onShowQuality }: SpineProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Keep the current section's chip visible as the page scrolls.
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    row.scrollTo({ left: Math.max(0, left) });
  }, [activeId]);

  return (
    <div className="md:hidden sticky top-[68px] z-[1050] bg-paper/95 backdrop-blur border-b border-gray-200">
      <div ref={rowRef} className="relative flex items-center gap-3 px-4 py-2 overflow-x-auto">
        <button
          type="button"
          onClick={onShowQuality}
          className="flex items-center gap-2 shrink-0 pr-3 border-r border-gray-300"
        >
          <span className={`w-8 h-8 rounded flex items-center justify-center font-bold ${gradeChipClass(kpi.grade)}`}>
            {kpi.grade}
          </span>
          <span className="text-sm font-semibold tabular-nums">{kpi.percentage}%</span>
        </button>
        {sections.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => scrollToSection(s.id)}
            aria-current={s.id === activeId ? 'location' : undefined}
            className={`flex items-center gap-1.5 shrink-0 rounded px-2 py-1 text-xs whitespace-nowrap ${
              s.id === activeId ? 'bg-white shadow-sheet font-semibold text-ink' : 'text-gray-600'
            }`}
          >
            <StateMark state={s.state} required={s.required} size={12} />
            <span>{s.label}</span>
            <span className="sr-only">: {s.note ?? stateLabel(s.state, s.required)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
