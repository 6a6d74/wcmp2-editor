import { useCallback, useEffect, useState } from 'react';

// Widths in CSS pixels. The spine is w-60; the editor needs room for its
// sheet (about 520px) plus the main column's side padding.
const SPINE_WIDTH = 240;
const MIN_EDITOR_WIDTH = 584;
const MIN_PANEL_WIDTH = 360;
export const DEFAULT_PANEL_WIDTH = 440;
/** From this width up, side panels sit beside the editor instead of over it. */
const SIDE_BY_SIDE_FROM = 1024;

function useViewportWidth(): number {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

/**
 * Lays out a right-hand side panel next to the editor.
 *
 * The panel pushes the editor aside until the editor reaches its minimum
 * width; any extra panel width then slides over the editor. The record
 * outline on the left always stays visible.
 */
export function usePanelLayout() {
  const viewport = useViewportWidth();
  const [requested, setRequested] = useState(DEFAULT_PANEL_WIDTH);

  const maxPanel = Math.max(MIN_PANEL_WIDTH, viewport - SPINE_WIDTH - 48);
  const clamp = useCallback(
    (w: number) => Math.round(Math.min(maxPanel, Math.max(MIN_PANEL_WIDTH, w))),
    [maxPanel],
  );

  const sideBySide = viewport >= SIDE_BY_SIDE_FROM;
  const roomToPush = Math.max(0, viewport - SPINE_WIDTH - MIN_EDITOR_WIDTH);

  /** How far the editor moves aside for a panel of the given width. */
  const pushFor = (panelWidth: number) => (sideBySide ? Math.min(panelWidth, roomToPush) : 0);

  return {
    panelWidth: clamp(requested),
    setPanelWidth: (w: number) => setRequested(clamp(w)),
    minPanelWidth: MIN_PANEL_WIDTH,
    maxPanelWidth: maxPanel,
    canResize: sideBySide,
    pushFor,
  };
}
