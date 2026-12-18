import type { FormEvent, ReactNode } from "react";

import Button from "./Button";

/**
 * Filters above a table. Children are fields (search first). "Reset" appears only when a filter is set.
 * It is a <form role="search">, so Enter in the search box submits and screen readers announce a search area.
 */
export default function FilterBar({ children, onSubmit, onReset, active, label, resetLabel }: {
  children: ReactNode;
  onSubmit?: () => void;
  onReset?: () => void;
  active: boolean;
  label: string;
  resetLabel: string;
}) {
  function submit(e: FormEvent) {
    e.preventDefault();
    onSubmit?.();
  }
  return (
    <form className="filters" role="search" aria-label={label} onSubmit={submit}>
      {children}
      {active && onReset && (
        <div className="filters__actions">
          <Button variant="ghost" onClick={onReset}>
            {resetLabel}
          </Button>
        </div>
      )}
    </form>
  );
}
