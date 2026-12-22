// @/lib/server/rate-limit-redis.ts
import { MemoryStore, type Store } from "./rate-limit";
import { isRedisReady, withRedis } from "./redis";

export type { Store };

/**
 * Compteur partagé dans Redis. Si Redis est indisponible, le comptage continue en
 * mémoire (par serveur) sans faire attendre la requête.
 */
export class RedisStore implements Store {
  private fallback = new MemoryStore();

  async increment(key: string, windowMs: number): Promise<{ count: number; ttl: number }> {
    if (!isRedisReady()) return this.fallback.increment(key, windowMs);

    const now = Date.now();
    const windowIndex = Math.floor(now / windowMs);
    const windowKey = `${key}:${windowMs}:${windowIndex}`;
    try {
      const [count] = await withRedis((redis) =>
        redis
          .multi()
          .incr(windowKey)
          .expire(windowKey, Math.ceil(windowMs / 1000))
          .exec<[number, number]>(),
      );
      return { count, ttl: (windowIndex + 1) * windowMs - now };
    } catch {
      return this.fallback.increment(key, windowMs);
    }
  }
}
