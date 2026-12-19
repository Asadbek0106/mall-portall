"use client";

import { useLang } from "./Session";
import Badge from "./ui/Badge";

/**
 * "DEMO" on records made by `manage.py seed_demo` (PRD A9: invented data must be clearly labelled).
 * The word is the same in both languages; the explanation is read out by screen readers and shown on hover.
 */
export default function DemoBadge() {
  const { t } = useLang();
  return (
    <span className="demo-badge" title={t.demo.explain}>
      <Badge tone="warning">
        DEMO<span className="visually-hidden">: {t.demo.explain}</span>
      </Badge>
    </span>
  );
}
