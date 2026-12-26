// lib/client/fetch-json.ts

/** Appelle une route /api du site ; lève une erreur portant le message français du serveur. */
export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error("Connexion impossible. Vérifiez votre réseau puis réessayez.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.details?.[0]?.message;
    throw new Error([body?.error?.message || body?.error || "Une erreur est survenue", detail].filter(Boolean).join(" : "));
  }
  return body as T;
}
