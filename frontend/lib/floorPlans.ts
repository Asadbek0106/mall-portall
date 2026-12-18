import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Floor plans are our own files in public/maps (checked by lib/floorPlans.test.ts), never user input.
// The file name comes from the admin (Floor.svg_file), so only a plain "name.svg" is accepted: no "../".
const SAFE_NAME = /^[A-Za-z0-9_-]+\.svg$/;

// A plan uploaded in the staff panel: Django cleaned it on upload (allow-list, no scripts: backend/adminapi/uploads.py).
// Only our own media path is fetched, from the backend on the server side.
const UPLOADED = /^\/media\/plans\/[A-Za-z0-9_.-]+\.svg$/;

export async function readUploadedPlan(path: string): Promise<string | null> {
  const base = process.env.API_URL;
  if (!base || !UPLOADED.test(path)) return null;
  try {
    const res = await fetch(`${base}${path}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const svg = await res.text();
    return svg.includes("<svg") ? svg : null;
  } catch {
    return null;
  }
}

export async function readFloorPlan(fileName: string): Promise<string | null> {
  if (!SAFE_NAME.test(fileName)) return null;
  try {
    const svg = await readFile(join(process.cwd(), "public", "maps", fileName), "utf-8");
    return svg.includes("<svg") ? svg : null;
  } catch {
    return null;
  }
}
