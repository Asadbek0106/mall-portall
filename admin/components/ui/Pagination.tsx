import { fill } from "../../lib/i18n";
import { pageCount, pageItems, pageRange } from "../../lib/pagination";
import Button from "./Button";

type Labels = { label: string; range: string; prev: string; next: string; page: string };

export default function Pagination({ page, pageSize, total, onChange, t }: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
  t: Labels;
}) {
  const pages = pageCount(total, pageSize);
  const { from, to } = pageRange(page, pageSize, total);
  return (
    <nav className="pagination" aria-label={t.label}>
      <span className="muted" aria-live="polite">
        {fill(t.range, { from, to, total })}
      </span>
      {pages > 1 && (
        <div className="row">
          <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            ‹ {t.prev}
          </Button>
          <ol>
            {pageItems(page, pages).map((item, i) =>
              item === "gap" ? (
                <li key={`gap-${i}`} className="pagination__gap" aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={item}>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="btn--icon"
                    aria-label={fill(t.page, { page: item })}
                    aria-current={item === page ? "page" : undefined}
                    onClick={() => onChange(item)}
                  >
                    {item}
                  </Button>
                </li>
              ),
            )}
          </ol>
          <Button size="sm" variant="ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>
            {t.next} ›
          </Button>
        </div>
      )}
    </nav>
  );
}
