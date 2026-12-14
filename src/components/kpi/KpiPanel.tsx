import type { KpiResult, KpiSummary } from '../../utils/kpiScorer';
import type { SectionInfo } from '../../utils/sectionStatus';
import { GRADES, gradeFor } from '../../utils/grades';
import { scrollToSection } from '../../utils/scroll';

interface Props {
  kpi: KpiSummary;
  sections: SectionInfo[];
  activeId: string;
}

function sectionForKpi(sections: SectionInfo[], kpiId: string): SectionInfo | undefined {
  return sections.find(s => s.kpiIds.includes(kpiId));
}

function CheckRow({ r, section }: { r: KpiResult; section?: SectionInfo }) {
  const unscored = r.maxScore === 0;
  const pct = unscored ? 0 : (r.score / r.maxScore) * 100;
  const cell = GRADES.find(g => g.grade === gradeFor(pct))?.cell ?? 'bg-blue-50';
  return (
    <li className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        {section ? (
          <button
            type="button"
            onClick={() => scrollToSection(section.id)}
            className="text-sm font-medium text-ink hover:text-blue-700 hover:underline text-left"
          >
            {r.name}
          </button>
        ) : (
          <span className="text-sm font-medium text-ink">{r.name}</span>
        )}
        <span className="text-xs text-gray-500 tabular-nums whitespace-nowrap">
          {unscored ? 'Not scored' : `${r.score} of ${r.maxScore}`}
        </span>
      </div>
      {!unscored && (
        <div className="mt-1.5 h-1 rounded-full bg-gray-200 overflow-hidden">
          <div className={`h-full ${cell} transition-[width]`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </li>
  );
}

export function Hints({ hints }: { hints: string[] }) {
  return (
    <ul className="space-y-2">
      {hints.map((h, i) => (
        <li key={i} className="text-sm text-gray-700 pl-3 border-l-2 border-blue-300 leading-snug">{h}</li>
      ))}
    </ul>
  );
}

/** Quality guidance: the checks for the section in view first, then every check. */
export function KpiPanel({ kpi, sections, activeId }: Props) {
  const active = sections.find(s => s.id === activeId);
  const activeResults = kpi.results.filter(r => active?.kpiIds.includes(r.id));
  const activeHints = activeResults.flatMap(r => r.hints);

  return (
    <div className="px-5 py-6 space-y-7">
      <section aria-labelledby="kpi-here">
        <h3 id="kpi-here" className="text-sm font-semibold text-ink mb-3">
          {active ? active.label : 'This section'}
        </h3>
        {activeResults.length === 0 ? (
          <p className="text-sm text-gray-500">No quality checks apply to this section.</p>
        ) : activeHints.length === 0 ? (
          <p className="text-sm text-gray-600">This section passes its quality checks.</p>
        ) : (
          <Hints hints={activeHints} />
        )}
      </section>

      <section aria-labelledby="kpi-all">
        <h3 id="kpi-all" className="text-sm font-semibold text-ink">All quality checks</h3>
        <ul className="divide-y divide-gray-100">
          {kpi.results.map(r => (
            <CheckRow key={r.id} r={r} section={sectionForKpi(sections, r.id)} />
          ))}
        </ul>
        <p className="text-xs text-gray-500 mt-3 leading-relaxed">
          Scores are estimated in your browser. Validate the record to get the official score from the validation service.
        </p>
      </section>
    </div>
  );
}
