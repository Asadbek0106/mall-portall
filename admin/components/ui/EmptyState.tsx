import type { ReactNode } from "react";

/** What to show instead of an empty table: what happened and what to do next (one action at most). */
export default function EmptyState({ title, text, icon = "○", action }: { title: string; text?: string; icon?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty__icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}
