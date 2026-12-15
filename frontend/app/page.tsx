// Temporary page: proves that the Next.js container builds and runs.
// The real pages arrive in Stage 2.
async function getBackendStatus(): Promise<string> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return "API_URL is not set";
  try {
    const res = await fetch(`${apiUrl}/health`, { cache: "no-store" });
    const data = await res.json();
    return `backend ${data.status}, version ${data.version}`;
  } catch {
    return "backend is not reachable";
  }
}

export default async function Home() {
  const status = await getBackendStatus();
  return (
    <main style={{ padding: 24, fontFamily: "Georgia, serif" }}>
      <h1>Asadbek</h1>
      <p>{status}</p>
    </main>
  );
}
