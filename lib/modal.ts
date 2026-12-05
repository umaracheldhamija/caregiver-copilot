// Calls the Modal app (modal/pattern_job.py). Returns null when Modal isn't set up or
// doesn't answer in time, so each route can fall back to the same logic in the app.
export async function callModal<T>(path: "/pattern" | "/research" | "/baseline", body: unknown): Promise<T | null> {
  const base = process.env.MODAL_URL?.replace(/\/$/, "");
  if (!base) return null;
  try {
    const res = await fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000), // a cold start can take ~8 s; one container is kept warm
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) as T;
    console.error(`Modal ${path} answered`, res.status);
  } catch (error) {
    console.error(`Modal ${path} unreachable:`, error);
  }
  return null;
}
