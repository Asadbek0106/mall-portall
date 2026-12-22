/** Image uploads go through the panel's Vercel proxy, which drops bodies of about 4.4 MB and more with a 502
 * (measured 2026-12-22). The server refuses images over 4 MB (backend/adminapi/uploads.py); the panel checks the
 * same limit first, so a big photo gets a clear message instead of a "server error". */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function imageTooBig(file: { size: number }): boolean {
  return file.size > MAX_IMAGE_BYTES;
}
