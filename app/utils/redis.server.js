import Redis from "ioredis";
import { BoundedTtlCache } from "./shopifyResilience.server.js";

let singletonClient = null;
let singletonUrl = null;
let lastErrorLogAt = 0;

function logRedisWarning(message) {
  const now = Date.now();
  if (now - lastErrorLogAt >= 15_000) {
    lastErrorLogAt = now;
    console.warn(`[redis] ${message}`);
  }
}

/**
 * Returns a shared `ioredis` client when `REDIS_URL` is configured, or `null` in local/single-node mode.
 * Configured with `enableOfflineQueue: false` so transient Redis outages fail fast to local RAM fallback
 * instead of stalling Shopify Admin HTTP requests.
 */
export function getRedisClient() {
  const url = String(process.env.REDIS_URL || "").trim();
  if (!url) return null;

  if (singletonClient && singletonUrl === url) {
    return singletonClient;
  }

  if (singletonClient) {
    try {
      singletonClient.disconnect();
    } catch {
      // ignore disconnect errors during reconfiguration
    }
  }

  singletonUrl = url;
  singletonClient = new Redis(url, {
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    enableOfflineQueue: false,
    enableReadyCheck: true,
    retryStrategy(times) {
      return Math.min(times * 500, 10_000);
    },
  });

  singletonClient.on("error", (err) => {
    logRedisWarning(err?.message || "Redis connection error");
  });

  return singletonClient;
}

/**
 * Probes Redis connectivity without throwing, returning `"disabled" | "connected" | "degraded"`.
 * @param {import("ioredis").Redis | null} [client]
 * @returns {Promise<"disabled" | "connected" | "degraded">}
 */
export async function pingRedis(client = getRedisClient()) {
  if (!client) return "disabled";
  if (client.status !== "ready") return "degraded";
  try {
    const res = await Promise.race([
      client.ping(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Redis ping timeout")), 1000)),
    ]);
    return res === "PONG" ? "connected" : "degraded";
  } catch {
    return "degraded";
  }
}

/**
 * Multi-replica Redis TTL cache with automatic fallback to in-process `BoundedTtlCache`
 * whenever `REDIS_URL` is unset or Redis is temporarily unreachable.
 */
export class SharedTtlCache {
  /**
   * @param {{
   *   prefix: string,
   *   ttlMs?: number,
   *   maxEntries?: number,
   *   getClient?: () => (import("ioredis").Redis | null),
   * }} opts
   */
  constructor({ prefix, ttlMs = 3 * 60 * 1000, maxEntries = 200, getClient = getRedisClient }) {
    this.prefix = String(prefix || "omnipromo:cache:");
    this.ttlMs = Math.max(1000, Number(ttlMs) || 180_000);
    this.getClient = getClient;
    this.localFallback = new BoundedTtlCache({ ttlMs: this.ttlMs, maxEntries });
  }

  /**
   * @param {string} key
   * @returns {string}
   */
  fullKey(key) {
    return `${this.prefix}${String(key || "_default")}`;
  }

  /**
   * @param {string} key
   * @returns {Promise<any>}
   */
  async get(key) {
    const client = this.getClient?.();
    if (client && client.status === "ready") {
      try {
        const raw = await client.get(this.fullKey(key));
        if (raw === null || raw === undefined) return undefined;
        return JSON.parse(raw);
      } catch (err) {
        logRedisWarning(`get fallback (${this.prefix}): ${err?.message || err}`);
      }
    }
    return this.localFallback.get(key);
  }

  /**
   * @param {string} key
   * @returns {Promise<boolean>}
   */
  async has(key) {
    return (await this.get(key)) !== undefined;
  }

  /**
   * @param {string} key
   * @param {*} value
   * @returns {Promise<void>}
   */
  async set(key, value) {
    this.localFallback.set(key, value);
    const client = this.getClient?.();
    if (client && client.status === "ready") {
      try {
        await client.set(this.fullKey(key), JSON.stringify(value), "PX", this.ttlMs);
      } catch (err) {
        logRedisWarning(`set fallback (${this.prefix}): ${err?.message || err}`);
      }
    }
  }

  /**
   * @param {string} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    this.localFallback.delete(key);
    const client = this.getClient?.();
    if (client && client.status === "ready") {
      try {
        await client.del(this.fullKey(key));
      } catch (err) {
        logRedisWarning(`delete fallback (${this.prefix}): ${err?.message || err}`);
      }
    }
  }
}
