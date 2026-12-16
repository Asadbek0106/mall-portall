import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Floor plans are our own files in public/maps (checked by lib/floorPlans.test.ts), never user input.
// The file name comes from the admin (Floor.svg_file), so only a plain "name.svg" is accepted: no "../".
const SAFE_NAME = /^[A-Za-z0-9_-]+\.svg$/;

export async function readFloorPlan(fileName: string): Promise<string | null> {
  if (!SAFE_NAME.test(fileName)) return null;
  try {
    const svg = await readFile(join(process.cwd(), "public", "maps", fileName), "utf-8");
    return svg.includes("<svg") ? svg : null;
  } catch {
    return null;
  }
}
