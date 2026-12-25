// lib/server/coalesce.ts
//
// Regroupe les lectures identiques et simultanées : au début et à la fin d'un
// combat, tous les téléphones demandent la même chose au même instant.

export interface Coalescer<T> {
  get(key: string, load: () => Promise<T>): Promise<T>;
}

/**
 * Garde le résultat de `load` pendant `ttlMs`, par clé. La clé doit contenir
 * l'état de la donnée (statut…) : un changement d'état relit alors la base.
 * Un échec, ou un résultat refusé par `keep`, n'est pas gardé.
 */
export function createCoalescer<T>(
  ttlMs: number,
  keep: (value: T) => boolean = () => true,
  maxEntries = 200,
): Coalescer<T> {
  const entries = new Map<string, { value: Promise<T>; expiresAt: number }>();

  return {
    get(key, load) {
      const found = entries.get(key);
      if (found && Date.now() < found.expiresAt) return found.value;

      if (entries.size >= maxEntries) entries.delete(entries.keys().next().value!);
      const entry = { value: load(), expiresAt: Date.now() + ttlMs };
      entries.delete(key);
      entries.set(key, entry);
      const forget = () => {
        if (entries.get(key) === entry) entries.delete(key);
      };
      entry.value.then((value) => {
        if (!keep(value)) forget();
      }, forget);
      return entry.value;
    },
  };
}
