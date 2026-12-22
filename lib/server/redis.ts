// lib/server/redis.ts
// Accès unique à Redis (Upstash) : connexion partagée, coupe-circuit et cache.
//
// Redis accélère l'application mais n'est jamais indispensable : s'il est absent,
// lent ou en panne, l'appel échoue vite et l'appelant utilise sa solution de repli.

import { Redis } from "@upstash/redis";

declare global {
  // eslint-disable-next-line no-var
  var __kokowa_redis_singleton: Redis | undefined;
  // eslint-disable-next-line no-var
  var __kokowa_redis_down_until: number | undefined;
  // eslint-disable-next-line no-var
  var __kokowa_memory_cache: Map<string, { value: unknown; expiresAt: number }> | undefined;
  // eslint-disable-next-line no-var
  var __kokowa_cache_inflight: Map<string, Promise<unknown>> | undefined;
}

/** Après un échec, Redis n'est plus sollicité pendant ce délai. */
const DOWN_MS = 30_000;

/** Client Redis, ou null (non configuré, ou hors production). */
export function getRedis(): Redis | null {
  if (globalThis.__kokowa_redis_singleton) return globalThis.__kokowa_redis_singleton;
  if (process.env.NODE_ENV !== "production") return null;

  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.UPSTASH_REDIS_TOKEN;
  if (!url?.startsWith("https://") || !token) return null;

  return (globalThis.__kokowa_redis_singleton = new Redis({
    url,
    token,
    retry: false,
    enableTelemetry: false,
  }));
}

/** Redis est configuré et n'a pas échoué récemment. */
export function isRedisReady(): boolean {
  return getRedis() !== null && Date.now() >= (globalThis.__kokowa_redis_down_until ?? 0);
}

/**
 * Exécute une opération Redis avec un temps limite. Lève une erreur si Redis est
 * indisponible : un échec coupe les appels suivants pendant 30 s, pour qu'une
 * panne ne ralentisse pas chaque requête de l'API.
 */
export async function withRedis<T>(fn: (redis: Redis) => Promise<T>, timeoutMs = 300): Promise<T> {
  const redis = getRedis();
  if (!redis || !isRedisReady()) throw new Error("redis-unavailable");

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fn(redis),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("redis-timeout")), timeoutMs);
      }),
    ]);
  } catch (error) {
    globalThis.__kokowa_redis_down_until = Date.now() + DOWN_MS;
    console.error("[redis] indisponible, repli pendant 30 s :", (error as Error)?.message);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// ─── Cache à deux niveaux ───────────────────────────────────────────────────

const memory = (globalThis.__kokowa_memory_cache ??= new Map());
const inflight = (globalThis.__kokowa_cache_inflight ??= new Map());
const MAX_MEMORY_ENTRIES = 500;

/**
 * Valeur en cache : mémoire du serveur, puis Redis (partagé entre serveurs), puis
 * `load`. Des demandes simultanées ne déclenchent qu'un seul calcul, et une erreur
 * n'est jamais mise en cache. Ne pas y mettre de données propres à un utilisateur.
 */
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  const hit = memory.get(key);
  if (hit && Date.now() < hit.expiresAt) return hit.value as T;

  const running = inflight.get(key);
  if (running) return running as Promise<T>;

  const promise = (async () => {
    // La date d'expiration voyage avec la valeur : la copie mémoire ne la prolonge pas
    let entry: { value: T; expiresAt: number } | null = null;
    if (isRedisReady()) {
      entry = await withRedis((r) => r.get<{ value: T; expiresAt: number }>(`cache:${key}`)).catch(() => null);
    }
    if (!entry || Date.now() >= entry.expiresAt) {
      entry = { value: await load(), expiresAt: Date.now() + ttlSeconds * 1000 };
      if (isRedisReady()) {
        const fresh = entry;
        await withRedis((r) => r.set(`cache:${key}`, fresh, { ex: ttlSeconds })).catch(() => {});
      }
    }
    if (memory.size >= MAX_MEMORY_ENTRIES) memory.delete(memory.keys().next().value!);
    memory.set(key, entry);
    return entry.value;
  })().finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}
