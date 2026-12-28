import process from "node:process";
import { execFileSync, spawn } from "node:child_process";

const dbUrl = (process.env.DATABASE_URL || "").trim();
const isPostgres = dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

function runNpmExec(args) {
  execFileSync("npm", ["exec", "--", ...args], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

if (isPostgres) {
  console.log("[docker-worker] PostgreSQL DATABASE_URL detected. Generating Prisma client...");
  runNpmExec(["prisma", "generate", "--schema=prisma/schema.postgresql.prisma"]);
} else {
  console.log("[docker-worker] SQLite mode detected. Generating Prisma client...");
  runNpmExec(["prisma", "generate", "--schema=prisma/schema.prisma"]);
}

const worker = spawn("node", ["scripts/worker.mjs"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    worker.kill(sig);
  });
}

worker.on("exit", (code) => {
  process.exit(code ?? 0);
});
