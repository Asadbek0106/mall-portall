# Lessons

One line per mistake that was corrected or gotcha that was found, plus the rule
that prevents it next time. Newest first.

<!--
- YYYY-MM-DD — <what happened> → Rule: <what we do from now on>
  e.g. 2026-12-20 — Deploy failed because .env was missing on the server → Rule: every new env var goes into .env.example in the same commit.
-->

- 2026-12-15 — Docker commands failed with no output because Docker Desktop was not running (and restarted mid-build) → Rule: run `docker info` first; if it fails, start Docker Desktop and wait before building.
- 2026-12-15 — Host port 8000 was already used by another local project's container → Rule: publish local ports through variables (`BACKEND_PORT`, default 8010) and check `docker ps` before choosing a port.
- 2026-12-15 — Open version ranges in requirements.txt can give a different build tomorrow → Rule: pin exact versions that were tested in a container; upgrade on purpose.
- 2026-12-15: Swagger UI crashed in tests with "Missing staticfiles manifest entry" because ManifestStaticFilesStorage needs collectstatic. Rule: use the manifest storage only when DEBUG is off (the prod image runs collectstatic).
- 2026-12-15: In Git Bash, `/tmp/...` passed to `docker compose exec` became a Windows path. Rule: prefix with `MSYS_NO_PATHCONV=1` when passing container paths from Git Bash.
- 2026-12-15: The frontend could not reach the backend because `API_URL` used the host port (`http://backend:8011`). Rule: between containers use the service name and the container's internal port (`http://backend:8000`); host ports are only for the browser on your computer.
- 2026-12-15: After deleting `app/layout.tsx` the Next dev server kept failing with "Could not parse module app/layout.tsx" (stale cache in the `.next` volume). Rule: after moving or deleting route files, `docker compose restart frontend`.
- 2026-12-15: A production frontend built while the backend was unreachable kept showing the error notice forever: `fetch(..., { next: { revalidate: 60 } })` alone did not make the failed page revalidate. Rule: set `export const revalidate = 60` on the `[lang]` layout, and test ISR with the prod image (start it without the backend at build time, wait 65 s, request twice).
- 2026-12-16: drei `<Html>` with React 19.3 logged "Attempted to synchronously unmount a root while React was already rendering" and one label never appeared. Rule: in R3F with React 19, prefer plain DOM labels positioned with `vector.project(camera)` over per-label React roots.
- 2026-12-16: The "camera line of sight" test passed with 0 crossings out of 192 checks, so it proved nothing. Rule: a geometry/visibility test must also assert that the situation it guards actually happens (here: more than 50 crossings), otherwise it passes vacuously.
- 2026-12-16: In React StrictMode dev, effects run twice; an effect that rewrote the URL removed `?view=list` before the second run of the effect that read it. Rule: read initial URL options once during the first render (`useState(() => params.get(...))`), and do not write the URL until state is decided.
- 2026-12-16: The Next dev server in Docker on Windows sometimes kept serving old code after edits, even with polling. Rule: if the browser shows behaviour the file no longer has, `docker compose restart frontend` before debugging.
- 2026-12-16: In three.js r155+ light intensities are physical; the old values (ambient 0.75, sun 1.4) left the new stone façade almost black. Rule: after changing materials, look at the scene in the browser and tune lights there (here: hemisphere 1.7, sun 2.6); never judge colours from code.
- 2026-12-16: Neighbour blocks at 22 % opacity looked almost solid once they touched the selected block under bright light, hiding its floors. Rule: transparency that is "enough" depends on light and distance; check the cutaway on a 360 px screen after any lighting change.
- 2026-12-16: A Next dev server renders every request fresh, so on-demand revalidation cannot be seen there; it looked like it "works" for the wrong reason. Rule: test caching and revalidation on a production build (`docker build --target prod`), with a control change that skips the signal.
- 2026-12-16: The proxy matcher redirected /api/revalidate to /uz/api/revalidate. Rule: when adding an API route, exclude `api/` from the locale proxy matcher.
- 2026-12-16: Two contrast bugs hid in states, not in the default look: the hero button's dark text on the global dark hover (2.3:1) and the bronze focus ring on the dark hero (1.2:1). Rule: check hover and focus colours on every background a component sits on, not only its resting colours.
- 2026-12-16: Text over a gradient cannot be checked by a script; compute the ratio at the gradient's brightest point (the hero glow gave 3.7:1 until its opacity was lowered).
- 2026-12-16: Changing a seed record's lookup field (the promotion title used in update_or_create) created a duplicate instead of updating it. Rule: when renaming a field that seed data looks up by, migrate or delete the old row in the same step and check the API for duplicates.
