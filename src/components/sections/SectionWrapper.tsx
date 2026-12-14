import type { ReactNode } from 'react';
import { StateMark } from '../layout/marks';
import { stateLabel } from '../../utils/grades';
import { useSectionInfo } from './sectionContext';

interface Props {
  id: string;
  title: string;
  required?: boolean;
  children: ReactNode;
}

export function SectionWrapper({ id, title, required, children }: Props) {
  const info = useSectionInfo(id);
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-[84px] md:scroll-mt-[68px] px-5 sm:px-10 pt-9 pb-10 border-t border-gray-200 first:border-t-0"
    >
      <header className="section-head flex items-center gap-3 mb-6">
        {info && <StateMark state={info.state} required={!!required} size={16} />}
        <h2
          id={headingId}
          tabIndex={-1}
          className="text-[22px] leading-tight font-semibold tracking-[-0.01em] text-ink focus:outline-none"
        >
          {title}
        </h2>
        {info && (
          <span className={`ml-auto text-sm text-right ${info.state === 'issue' ? 'text-red-700' : 'text-gray-500'}`}>
            {info.note ?? stateLabel(info.state, !!required)}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}
