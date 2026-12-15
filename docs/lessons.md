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
