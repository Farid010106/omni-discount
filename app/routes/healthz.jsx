import prisma from "../db.server";
import { pingRedis } from "../utils/redis.server";

/**
 * Lightweight readiness & liveness probe for container orchestrators (Railway / Docker).
 * Avoids React SSR rendering overhead and verifies PostgreSQL/SQLite connectivity
 * plus optional Redis cache status.
 */
export const loader = async () => {
  try {
    const [, redisStatus] = await Promise.all([
      prisma.$queryRaw`SELECT 1`,
      pingRedis().catch(() => "degraded"),
    ]);
    return Response.json(
      {
        status: "ok",
        db: "connected",
        redis: redisStatus,
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("Healthcheck DB probe failed:", err?.message || err);
    return Response.json(
      { status: "degraded", db: "unreachable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
};
