export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  // Move focus to the section heading so keyboard and screen-reader users land there too.
  el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}
