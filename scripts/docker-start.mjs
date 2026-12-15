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
  console.log("[docker-start] PostgreSQL DATABASE_URL detected. Generating Prisma client & syncing schema...");
  runNpmExec(["prisma", "generate", "--schema=prisma/schema.postgresql.prisma"]);
  runNpmExec(["prisma", "db", "push", "--schema=prisma/schema.postgresql.prisma", "--skip-generate"]);
} else {
  console.log("[docker-start] SQLite mode detected. Generating Prisma client & running migrations...");
  runNpmExec(["prisma", "generate", "--schema=prisma/schema.prisma"]);
  runNpmExec(["prisma", "migrate", "deploy", "--schema=prisma/schema.prisma"]);
}

const server = spawn("npm", ["run", "start"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    server.kill(sig);
  });
}

server.on("exit", (code) => {
  process.exit(code ?? 0);
});
