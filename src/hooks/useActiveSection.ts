import { useEffect, useState } from 'react';

/** Tracks which section is in the reading band near the top of the viewport. */
export function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join('|');

  useEffect(() => {
    const list = key.split('|');
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      entries => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const first = list.find(id => visible.get(id));
        if (first) setActive(first);
      },
      // A band from just under the header to 55% down the screen.
      { rootMargin: '-90px 0px -45% 0px' },
    );
    for (const id of list) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);

  return active;
}
