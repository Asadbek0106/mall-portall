import type { Category, StoreSummary } from "./api";

/**
 * A few stores for the home page, taken in turn from every category, so no category is left out while there is room.
 * Each category starts one store later: stores come in name order, and six names with the same first letter look alike.
 * There is no popularity data on the public site, so the page must not call them "popular".
 */
export function homeStores(stores: StoreSummary[], categories: Category[], count: number): StoreSummary[] {
  const queues = categories.map((c, i) => {
    const own = stores.filter((s) => s.categories.includes(c.slug));
    const start = own.length ? i % own.length : 0;
    return [...own.slice(start), ...own.slice(0, start)];
  });
  const picked = new Set<StoreSummary>();
  for (let row = 0; picked.size < count && queues.some((q) => row < q.length); row++) {
    for (const q of queues) if (q[row] && picked.size < count) picked.add(q[row]);
  }
  return [...picked];
}
