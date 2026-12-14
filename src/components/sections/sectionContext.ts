import { createContext, useContext } from 'react';
import type { SectionInfo } from '../../utils/sectionStatus';

export const SectionStatusContext = createContext<SectionInfo[]>([]);

export function useSectionInfo(id: string): SectionInfo | undefined {
  return useContext(SectionStatusContext).find(s => s.id === id);
}
