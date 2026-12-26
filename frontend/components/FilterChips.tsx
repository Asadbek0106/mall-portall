"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { halfCutSpace } from "../lib/chipRow";

type Option = { value: string; label: string; ariaLabel?: string };


/**
 * One choice out of a few, as buttons. With `scroll` it is a single row on phones that moves sideways: the space
 * is adjusted so the last visible button is cut in half (a hint of more; see chipRow.ts), and the chosen one moves
 * into view.
 */
export default function FilterChips({
  label,
  options,
  value,
  onChange,
  scroll = false,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  scroll?: boolean;
}) {
  const row = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = row.current;
    if (!scroll || !el) return;
    const fit = () => {
      el.style.removeProperty("--chip-gap");
      el.style.removeProperty("--chip-pad");
      if (el.scrollWidth <= el.clientWidth) return; // everything fits, or the row wraps
      const centers = [...el.children].map((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2);
      const space = halfCutSpace(centers, el.clientWidth);
      if (!space) return;
      el.style.setProperty("--chip-gap", `${space.gap}px`);
      el.style.setProperty("--chip-pad", `${space.pad}px`);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [scroll, options.length, label]);

  // Only the row moves, never the page (scrollIntoView could move both).
  useEffect(() => {
    const el = row.current;
    const chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (scroll && el && chip) el.scrollTo({ left: chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2 });
  }, [scroll, value]);

  return (
    <div ref={row} role="group" aria-label={label} className={scroll ? "filter-chips filter-chips-scroll" : "filter-chips"}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="chip"
          aria-pressed={o.value === value}
          aria-label={o.ariaLabel}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
