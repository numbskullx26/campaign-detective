export async function getJSON<T>(
  path: string,
  signal: AbortSignal,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(path, { ...options, signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(
      typeof body?.detail === "string"
        ? body.detail
        : `Request failed (HTTP ${response.status})`,
    );
  }
  return response.json();
}
