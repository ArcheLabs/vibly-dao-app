import { Redis } from "@upstash/redis";

type RedisSetOptions = {
  ex?: number;
  nx?: boolean;
};

type RedisClientLike = {
  del(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
  get<T = string>(key: string): Promise<T | null>;
  getdel<T = string>(key: string): Promise<T | null>;
  incr(key: string): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  set(
    key: string,
    value: unknown,
    options?: RedisSetOptions
  ): Promise<"OK" | null>;
  setnx(key: string, value: unknown): Promise<number>;
  ttl(key: string): Promise<number>;
};

type InMemoryRedisValue = {
  expiresAt: number | null;
  value: unknown;
};

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let cachedRedisClient: RedisClientLike | null = null;
let didWarnAboutFallback = false;

const inMemoryStore = new Map<string, InMemoryRedisValue>();

function warnRedisFallback() {
  if (didWarnAboutFallback) return;

  didWarnAboutFallback = true;
  console.warn(
    "[redis] Upstash Redis env is missing; using in-memory fallback for this process."
  );
}

function getExpiryTimestamp(seconds?: number) {
  return typeof seconds === "number" && seconds > 0
    ? Date.now() + seconds * 1000
    : null;
}

function readInMemoryValue<T = unknown>(key: string): T | null {
  const entry = inMemoryStore.get(key);

  if (!entry) return null;

  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    inMemoryStore.delete(key);
    return null;
  }

  return entry.value as T;
}

function createInMemoryRedisClient(): RedisClientLike {
  return {
    async del(key) {
      const existed = inMemoryStore.delete(key);
      return existed ? 1 : 0;
    },

    async expire(key, seconds) {
      const value = readInMemoryValue(key);
      if (value === null) return 0;

      inMemoryStore.set(key, {
        value,
        expiresAt: getExpiryTimestamp(seconds),
      });
      return 1;
    },

    async get<T = string>(key) {
      return readInMemoryValue<T>(key);
    },

    async getdel<T = string>(key) {
      const value = readInMemoryValue<T>(key);
      inMemoryStore.delete(key);
      return value;
    },

    async incr(key) {
      const currentValue = readInMemoryValue<number | string>(key);
      const nextValue = Number(currentValue ?? 0) + 1;
      const expiresAt = inMemoryStore.get(key)?.expiresAt ?? null;

      inMemoryStore.set(key, {
        value: nextValue,
        expiresAt,
      });

      return nextValue;
    },

    async keys(pattern) {
      const regex = new RegExp(
        `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`
      );

      return [...inMemoryStore.keys()].filter((key) => {
        const value = readInMemoryValue(key);
        return value !== null && regex.test(key);
      });
    },

    async set(key, value, options) {
      if (options?.nx && readInMemoryValue(key) !== null) {
        return null;
      }

      inMemoryStore.set(key, {
        value,
        expiresAt: getExpiryTimestamp(options?.ex),
      });

      return "OK";
    },

    async setnx(key, value) {
      if (readInMemoryValue(key) !== null) {
        return 0;
      }

      inMemoryStore.set(key, {
        value,
        expiresAt: null,
      });

      return 1;
    },

    async ttl(key) {
      const entry = inMemoryStore.get(key);
      const value = readInMemoryValue(key);

      if (value === null || !entry) return -2;
      if (entry.expiresAt === null) return -1;

      return Math.max(Math.ceil((entry.expiresAt - Date.now()) / 1000), 0);
    },
  };
}

function getRedisClient(): RedisClientLike {
  if (cachedRedisClient) {
    return cachedRedisClient;
  }

  if (redisUrl && redisToken) {
    cachedRedisClient = new Redis({
      url: redisUrl,
      token: redisToken,
    }) as RedisClientLike;

    return cachedRedisClient;
  }

  warnRedisFallback();
  cachedRedisClient = createInMemoryRedisClient();
  return cachedRedisClient;
}

const redis: RedisClientLike = {
  del(key) {
    return getRedisClient().del(key);
  },
  expire(key, seconds) {
    return getRedisClient().expire(key, seconds);
  },
  get(key) {
    return getRedisClient().get(key);
  },
  getdel(key) {
    return getRedisClient().getdel(key);
  },
  incr(key) {
    return getRedisClient().incr(key);
  },
  keys(pattern) {
    return getRedisClient().keys(pattern);
  },
  set(key, value, options) {
    return getRedisClient().set(key, value, options);
  },
  setnx(key, value) {
    return getRedisClient().setnx(key, value);
  },
  ttl(key) {
    return getRedisClient().ttl(key);
  },
};

export default redis;

export class ViewTracker {
  private static DEDUP_KEY_PREFIX = "vseen";
  private static COUNTER_KEY_PREFIX = "vcount";
  private static DEDUP_TTL = 24 * 60 * 60; // 24 hours

  static async trackView(
    targetType: "topic",
    targetId: number,
    address?: string,
    ipHash?: string
  ): Promise<boolean> {
    try {
      let viewerKey: string;
      if (address) {
        viewerKey = `user:${address.toLowerCase()}`;
      } else if (ipHash) {
        viewerKey = `ip:${ipHash}`;
      } else {
        // Anonymous - always count as unique
        viewerKey = `anon:${Date.now()}:${Math.random()}`;
      }

      const targetKey = `${targetType}:${targetId}`;
      const dedupKey = `${this.DEDUP_KEY_PREFIX}:${targetKey}:${viewerKey}`;

      const counterKey = `${this.COUNTER_KEY_PREFIX}:${targetKey}`;

      const isNewView = await redis.setnx(dedupKey, "1");

      if (isNewView) {
        await redis.expire(dedupKey, this.DEDUP_TTL);
        await redis.incr(counterKey);
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error tracking view in Redis:", error);
      throw error;
    }
  }

  static async getRedisOverlay(
    targetType: "topic",
    targetId: number
  ): Promise<number> {
    try {
      const targetKey = `${targetType}:${targetId}`;
      const counterKey = `${this.COUNTER_KEY_PREFIX}:${targetKey}`;
      const count = await redis.get(counterKey);
      return parseInt((count as string) || "0");
    } catch (error) {
      console.error("Error getting Redis overlay:", error);
      return 0;
    }
  }

  static async getAllTargetsWithOverlay(): Promise<
    Array<{
      targetType: "topic";
      targetId: number;
      overlayCount: number;
    }>
  > {
    try {
      const pattern = `${this.COUNTER_KEY_PREFIX}:*`;
      const keys = await redis.keys(pattern);

      const results = [];

      for (const key of keys) {
        // Parse: vcount:post:123
        const parts = key.split(":");
        if (parts.length !== 3) continue;

        const targetType = parts[1] as "topic";
        const targetId = parseInt(parts[2]);

        if (!targetType || !targetId || isNaN(targetId)) continue;

        const count = parseInt((await redis.get(key)) || "0");

        if (count > 0) {
          results.push({
            targetType,
            targetId,
            overlayCount: count,
          });
        }
      }

      return results;
    } catch (error) {
      console.error("Error getting all targets with overlay:", error);
      return [];
    }
  }

  static async resetCounters(
    targetType: "topic",
    targetId: number
  ): Promise<void> {
    try {
      const targetKey = `${targetType}:${targetId}`;
      const counterKey = `${this.COUNTER_KEY_PREFIX}:${targetKey}`;
      await redis.del(counterKey);
    } catch (error) {
      console.error("Error resetting counters:", error);
      throw error;
    }
  }
}
