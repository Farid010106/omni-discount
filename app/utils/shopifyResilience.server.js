/**
 * Multi-tenant resilience primitives for high-concurrency Flash Sale workloads (100+ stores).
 * - BoundedTtlCache: prevents unbounded heap growth in long-lived Node.js processes.
 * - runWithConcurrency: bounds outbound Shopify API fan-out so mutations do not burst 429s.
 * - executeShopifyGraphql: centralized GraphQL retry (THROTTLED/5xx) + leaky-bucket pacing.
 * - CoalescedShopTaskQueue: serializes & deduplicates heavy per-shop storefront sync jobs.
 */

export class BoundedTtlCache {
  /**
   * @param {{ ttlMs?: number, maxEntries?: number }} [opts]
   */
  constructor({ ttlMs = 3 * 60 * 1000, maxEntries = 200 } = {}) {
    this.ttlMs = Math.max(1000, Number(ttlMs) || 180000);
    this.maxEntries = Math.max(1, Number(maxEntries) || 200);
    this.store = new Map();
  }

  get size() {
    return this.store.size;
  }

  /**
   * @param {string} key
   * @param {number} [now]
   */
  get(key, now = Date.now()) {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (now - entry.time >= this.ttlMs) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh insertion order for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  /**
   * @param {string} key
   * @param {number} [now]
   */
  has(key, now = Date.now()) {
    return this.get(key, now) !== undefined;
  }

  /**
   * @param {string} key
   * @param {*} value
   * @param {number} [now]
   */
  set(key, value, now = Date.now()) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, time: now });
  }

  /**
   * @param {string} key
   */
  delete(key) {
    return this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }
}

/**
 * Executes `workerFn(item, index)` across `items` with at most `concurrency` active promises.
 * @template T, R
 * @param {T[]} items
 * @param {number} concurrency
 * @param {(item: T, index: number) => Promise<R>} workerFn
 * @returns {Promise<R[]>}
 */
export async function runWithConcurrency(items, concurrency, workerFn) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return [];
  const limit = Math.max(1, Math.min(Number(concurrency) || 1, list.length));
  const results = new Array(list.length);
  let cursor = 0;

  async function worker() {
    while (cursor < list.length) {
      const idx = cursor++;
      results[idx] = await workerFn(list[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isThrottledError(json, err) {
  const gqlErrors = Array.isArray(json?.errors) ? json.errors : [];
  const hasThrottleCode = gqlErrors.some(
    (e) =>
      e?.extensions?.code === "THROTTLED" ||
      e?.extensions?.code === "MAX_COST_EXCEEDED" ||
      String(e?.message || "").toLowerCase().includes("throttled"),
  );
  if (hasThrottleCode) return true;

  const status = err?.status || err?.response?.status;
  if (status === 429 || status === 502 || status === 503 || status === 504) return true;
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("throttled") || msg.includes("429") || msg.includes("econnreset") || msg.includes("etimedout");
}

/**
 * Centralized Shopify Admin GraphQL executor with THROTTLED exponential backoff + jitter
 * and proactive leaky-bucket pacing based on `extensions.cost.throttleStatus`.
 *
 * @param {{ graphql: Function }} admin
 * @param {string} query
 * @param {{
 *   variables?: Record<string, any>,
 *   maxAttempts?: number,
 *   baseDelayMs?: number,
 *   jitterMs?: number,
 *   minAvailablePoints?: number,
 *   maxThrottleWaitMs?: number,
 *   sleepFn?: (ms: number) => Promise<void>,
 * }} [options]
 * @returns {Promise<any>} Parsed JSON response from Shopify GraphQL
 */
export async function executeShopifyGraphql(admin, query, options = {}) {
  const {
    variables,
    maxAttempts = 4,
    baseDelayMs = 450,
    jitterMs = 200,
    minAvailablePoints = 150,
    maxThrottleWaitMs = 2500,
    sleepFn = defaultSleep,
  } = options;

  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response =
        variables !== undefined
          ? await admin.graphql(query, { variables })
          : await admin.graphql(query);

      const json = typeof response?.json === "function" ? await response.json() : response;

      if (isThrottledError(json, null) && attempt < maxAttempts) {
        const throttleStatus = json?.extensions?.cost?.throttleStatus;
        const restoreRate = Math.max(1, Number(throttleStatus?.restoreRate) || 50);
        const currentlyAvailable = Number(throttleStatus?.currentlyAvailable ?? 0);
        const bucketWaitMs =
          currentlyAvailable < minAvailablePoints
            ? Math.min(maxThrottleWaitMs, Math.ceil(((minAvailablePoints - currentlyAvailable) / restoreRate) * 1000))
            : 0;
        const expDelay = baseDelayMs * 2 ** (attempt - 1);
        const jitter = jitterMs > 0 ? Math.floor(Math.random() * jitterMs) : 0;
        await sleepFn(Math.max(expDelay + jitter, bucketWaitMs));
        continue;
      }

      // Proactive pacing on healthy responses when cost bucket drops below threshold
      const throttleStatus = json?.extensions?.cost?.throttleStatus;
      if (throttleStatus && typeof throttleStatus.currentlyAvailable === "number") {
        const available = throttleStatus.currentlyAvailable;
        if (available < minAvailablePoints) {
          const restoreRate = Math.max(1, Number(throttleStatus.restoreRate) || 50);
          const paceMs = Math.min(
            maxThrottleWaitMs,
            Math.ceil(((minAvailablePoints - available) / restoreRate) * 1000),
          );
          if (paceMs > 0) {
            await sleepFn(paceMs);
          }
        }
      }

      return json;
    } catch (err) {
      lastError = err;
      if (!isThrottledError(null, err) || attempt >= maxAttempts) {
        throw err;
      }
      const expDelay = baseDelayMs * 2 ** (attempt - 1);
      const jitter = jitterMs > 0 ? Math.floor(Math.random() * jitterMs) : 0;
      await sleepFn(expDelay + jitter);
    }
  }

  if (lastError) throw lastError;
  return {};
}

/**
 * Serializes heavy per-shop tasks and coalesces burst triggers into a single trailing run.
 * Multi-tenant safe: different `shopKey` tenants run concurrently without blocking each other.
 */
export class CoalescedShopTaskQueue {
  constructor() {
    this.activeShops = new Map();
    this.pendingTasks = new Map();
  }

  /**
   * @template T
   * @param {string} shopKey
   * @param {() => Promise<T>} taskFn
   * @returns {Promise<T>}
   */
  enqueue(shopKey, taskFn) {
    const key = String(shopKey || "_default");
    const active = this.activeShops.get(key);

    if (!active) {
      const runPromise = (async () => {
        try {
          const firstResult = await taskFn();
          while (this.pendingTasks.has(key)) {
            const nextEntry = this.pendingTasks.get(key);
            this.pendingTasks.delete(key);
            try {
              const trailingResult = await nextEntry.taskFn();
              nextEntry.resolve(trailingResult);
            } catch (err) {
              nextEntry.reject(err);
            }
          }
          return firstResult;
        } finally {
          this.activeShops.delete(key);
        }
      })();
      this.activeShops.set(key, runPromise);
      return runPromise;
    }

    // Coalesce multiple queued updates for the same shop into a single trailing execution
    const existingPending = this.pendingTasks.get(key);
    if (existingPending) {
      existingPending.taskFn = taskFn;
      return existingPending.promise;
    }

    let resolvePending;
    let rejectPending;
    const pendingPromise = new Promise((resolve, reject) => {
      resolvePending = resolve;
      rejectPending = reject;
    });
    this.pendingTasks.set(key, {
      taskFn,
      resolve: resolvePending,
      reject: rejectPending,
      promise: pendingPromise,
    });
    return pendingPromise;
  }
}
