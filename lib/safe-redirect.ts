const BASE = "http://interne.invalid";

/**
 * Adresse interne vers laquelle revenir après la connexion.
 * Toute adresse qui sortirait du site (`//site`, `/\site`, `https:`…) est refusée :
 * on compare l'origine calculée par l'analyseur d'URL, comme le ferait le navigateur.
 */
export function safeRedirect(target: string | null | undefined, fallback = "/"): string {
  if (!target || !target.startsWith("/")) return fallback;
  try {
    const url = new URL(target, BASE);
    if (url.origin !== BASE || url.pathname.startsWith("//") || url.pathname.startsWith("/auth/")) {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Page demandée avant la connexion (`?redirect=…`). À appeler dans le navigateur. */
export function redirectAfterSignIn(): string {
  return safeRedirect(new URLSearchParams(window.location.search).get("redirect"));
}

export function signInUrl(returnTo: string): string {
  return `/auth/sign-in?redirect=${encodeURIComponent(returnTo)}`;
}
