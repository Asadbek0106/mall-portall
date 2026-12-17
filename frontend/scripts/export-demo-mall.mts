// One source for the demo mall: the 3D data in lib/demo3d/data.ts.
// Developer, 2026-12-17: "Sayt = 3D" - the store list and the 2D map show the same 4 blocks and 60 shops as /3d.
//
// Writes:
//   lib/demo3d/demo-mall.json     buildings, categories and shops for the backend seed (copied to backend/catalog/)
//   public/maps/<A-D>-<floor>.svg the 2D floor plans, drawn from the same shop rectangles as the 3D floors
//
// Run in the frontend container, then copy the JSON to the backend:
//   docker compose exec frontend node --experimental-strip-types scripts/export-demo-mall.mts
//   cp frontend/lib/demo3d/demo-mall.json backend/catalog/demo_mall.json
// lib/demo3d/demo-mall.test.ts fails when data.ts changes and this was not re-run.
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { buildDemoMall, floorPlanSvg } from "../lib/demo3d/export.ts";
import { BUILDINGS } from "../lib/demo3d/data.ts";

const root = join(import.meta.dirname, "..");
const mall = buildDemoMall();
writeFileSync(join(root, "lib", "demo3d", "demo-mall.json"), JSON.stringify(mall, null, 2) + "\n");
for (const b of BUILDINGS) {
  for (const f of b.floors) {
    writeFileSync(join(root, "public", "maps", `${b.id}-${f}.svg`), floorPlanSvg(b.id, f));
  }
}
console.log(`demo mall: ${mall.buildings.length} blocks, ${mall.shops.length} shops, ${BUILDINGS.length * 3} plans`);
