import { PrismaClient } from "@prisma/client";

/**
 * Optionally appends PostgreSQL pool parameters (`connection_limit`, `pool_timeout`)
 * when `PRISMA_CONNECTION_LIMIT` or `PRISMA_POOL_TIMEOUT` are set for multi-replica scaling.
 * Leaves SQLite URLs and already-configured PostgreSQL URLs untouched.
 *
 * @param {string | undefined} rawUrl
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | undefined}
 */
export function resolvePooledDatabaseUrl(rawUrl, env = process.env) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return undefined;
  if (!trimmed.startsWith("postgres://") && !trimmed.startsWith("postgresql://")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const connLimit = Number(env.PRISMA_CONNECTION_LIMIT);
    const poolTimeout = Number(env.PRISMA_POOL_TIMEOUT);

    if (Number.isFinite(connLimit) && connLimit > 0 && !parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", String(Math.floor(connLimit)));
    }
    if (Number.isFinite(poolTimeout) && poolTimeout > 0 && !parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", String(Math.floor(poolTimeout)));
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

function createPrismaClient() {
  const pooledUrl = resolvePooledDatabaseUrl(process.env.DATABASE_URL);
  return pooledUrl
    ? new PrismaClient({ datasources: { db: { url: pooledUrl } } })
    : new PrismaClient();
}

if (process.env.NODE_ENV !== "production") {
  if (!global.prismaGlobal) {
    global.prismaGlobal = createPrismaClient();
  }
}

const prisma = global.prismaGlobal ?? createPrismaClient();

export default prisma;
