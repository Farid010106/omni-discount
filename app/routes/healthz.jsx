import prisma from "../db.server";

/**
 * Lightweight readiness & liveness probe for container orchestrators (Railway / Docker).
 * Avoids React SSR rendering overhead and verifies PostgreSQL/SQLite connectivity.
 */
export const loader = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      { status: "ok", db: "connected", timestamp: new Date().toISOString() },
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
