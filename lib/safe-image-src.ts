/**
 * next/image plante (et fait planter toute la page) si `src` n'est ni une URL
 * absolue ni un chemin commençant par « / » (ex. « amadou-souley.jpg » saisi
 * en base). On remplace alors par une image par défaut.
 */
export function safeImageSrc(src: string | null | undefined, fallback = "/placeholder.svg"): string {
  if (!src) return fallback;
  const value = src.trim();
  if (/^(https?:\/\/|\/|data:|blob:)/i.test(value)) return value;
  return fallback;
}
