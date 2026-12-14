import { CheckCircle2, XCircle, MinusCircle, Loader2 } from 'lucide-react';
import type { EtsTestResult, ValidationResult } from '../../hooks/useValidation';
import type { SectionInfo } from '../../utils/sectionStatus';
import { Drawer } from '../layout/Overlay';
import { scrollToSection } from '../../utils/scroll';
import { gradeChipClass } from '../../utils/grades';

interface Props {
  result: ValidationResult;
  sections: SectionInfo[];
  onClose: () => void;
}

// Map pywcmp ETS test ids (e.g. ".../test_requirement_contacts") to editor sections.
const TEST_SECTION_RULES: [RegExp, string][] = [
  [/data_?policy|license|licence/i, 'datapolicy'],
  [/contact/i, 'contacts'],
  [/link|distribution/i, 'links'],
  [/theme|concept/i, 'themes'],
  [/geospatial|geometry|spatial|bbox/i, 'geospatial'],
  [/temporal|time/i, 'temporal'],
  [/keyword|version|external|status|rights/i, 'optional'],
  [/title|description|type$|properties_type|resource_type/i, 'properties'],
  [/identifier|\bid\b|creat|updat|record/i, 'identity'],
];

function sectionForTest(test: EtsTestResult): string | undefined {
  const key = `${test.id} ${test.title}`;
  return TEST_SECTION_RULES.find(([re]) => re.test(key))?.[1];
}

function TestRow({ test, sections, onGo }: { test: EtsTestResult; sections: SectionInfo[]; onGo: (id: string) => void }) {
  const sectionId = sectionForTest(test);
  const section = sections.find(s => s.id === sectionId);
  return (
    <li className="flex items-start gap-3 px-5 py-3">
      {test.status === 'passed' ? (
        <CheckCircle2 size={16} className="text-blue-600 shrink-0 mt-0.5" aria-label="Passed" />
      ) : test.status === 'failed' ? (
        <XCircle size={16} className="text-red-600 shrink-0 mt-0.5" aria-label="Failed" />
      ) : (
        <MinusCircle size={16} className="text-gray-400 shrink-0 mt-0.5" aria-label="Skipped" />
      )}
      <div className="min-w-0 flex-1">
        <div className="text-sm text-ink">{test.title}</div>
        {test.message && <div className="text-xs text-red-700 mt-0.5 break-words">{test.message}</div>}
        {test.status === 'failed' && section && (
          <button
            type="button"
            onClick={() => onGo(section.id)}
            className="text-xs font-medium text-blue-700 hover:underline mt-1"
          >
            Go to {section.label.toLowerCase()}
          </button>
        )}
      </div>
    </li>
  );
}

export function ValidationPanel({ result, sections, onClose }: Props) {
  const tests = result.ets?.tests ?? [];
  const failed = tests.filter(t => t.status === 'failed');
  const others = tests.filter(t => t.status !== 'failed');

  // On narrow screens the panel covers the form, so close it before moving there.
  const go = (id: string) => {
    if (window.matchMedia('(max-width: 1023px)').matches) onClose();
    scrollToSection(id);
  };

  const status = result.loading ? null : result.error ? (
    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700">Stopped</span>
  ) : result.ets ? (
    result.ets.passed ? (
      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800">Passed</span>
    ) : (
      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700">
        {failed.length} {failed.length === 1 ? 'test' : 'tests'} failed
      </span>
    )
  ) : null;

  return (
    <Drawer title="Validation results" onClose={onClose} aside={status}>
      {result.loading && (
        <div className="flex flex-col items-center justify-center py-20 gap-3" role="status">
          <Loader2 size={28} className="animate-spin text-blue-600" />
          <p className="text-sm text-gray-600">Checking the record with the validation service…</p>
        </div>
      )}

      {!result.loading && result.error && (
        <div className="m-5 p-4 border-l-4 border-red-600 bg-red-50 rounded-r-md">
          <div className="text-sm font-semibold text-red-800">Validation stopped</div>
          <div className="text-sm text-red-800 mt-1 break-words">{result.error}</div>
          <div className="text-sm text-red-800 mt-2">Complete the sections marked in the outline, then validate again.</div>
        </div>
      )}

      {!result.loading && result.kpi && (
        <section className="px-5 pt-5 pb-4 border-b border-gray-200" aria-labelledby="val-kpi">
          <h3 id="val-kpi" className="text-sm font-semibold text-ink mb-3">Official quality score</h3>
          <div className="flex items-center gap-3">
            <span className={`w-11 h-11 rounded-md flex items-center justify-center text-xl font-bold ${gradeChipClass(result.kpi.grade)}`}>
              {result.kpi.grade}
            </span>
            <div className="leading-tight">
              <div className="text-lg font-semibold text-ink tabular-nums">{result.kpi.percentage}%</div>
              <div className="text-xs text-gray-500 tabular-nums">{result.kpi.score} of {result.kpi.maxScore} points</div>
            </div>
          </div>
        </section>
      )}

      {!result.loading && result.ets && (
        <section aria-labelledby="val-ets" className="pb-6">
          <div className="px-5 pt-5 pb-2 flex items-baseline gap-2">
            <h3 id="val-ets" className="text-sm font-semibold text-ink">Conformance tests</h3>
            {result.ets.version && <span className="text-xs text-gray-500 ml-auto">pywcmp {result.ets.version}</span>}
          </div>

          {tests.length === 0 ? (
            <p className="px-5 text-sm text-gray-600">
              {result.ets.passed ? 'All conformance tests passed.' : 'The service gave no breakdown of the tests.'}
            </p>
          ) : (
            <>
              {failed.length > 0 && (
                <ul className="divide-y divide-gray-100 border-y border-gray-100 bg-red-50/40">
                  {failed.map((t, i) => <TestRow key={`f${i}`} test={t} sections={sections} onGo={go} />)}
                </ul>
              )}
              <details className="group" open={failed.length === 0}>
                <summary className="px-5 py-3 text-sm text-gray-600 cursor-pointer hover:text-ink">
                  {others.length} {others.length === 1 ? 'test' : 'tests'} passed or skipped
                </summary>
                <ul className="divide-y divide-gray-100">
                  {others.map((t, i) => <TestRow key={`o${i}`} test={t} sections={sections} onGo={go} />)}
                </ul>
              </details>
            </>
          )}
        </section>
      )}
    </Drawer>
  );
}
