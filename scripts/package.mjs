#!/usr/bin/env node
/**
 * Package Axle for distribution.
 * Builds the app, then creates dist/ with standalone server + static assets + start script,
 * and dist/axle-<version>.tar.gz.
 */
import { spawnSync } from "child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const dist = join(root, "dist");

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version || "0.1.0";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", cwd: root, ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log("Building...");
run("npm", ["run", "build"]);

if (existsSync(dist)) rmSync(dist, { recursive: true });
mkdirSync(dist, { recursive: true });

console.log("Copying standalone output...");
const standaloneDir = join(root, ".next", "standalone");
// Next.js may nest server.js under a path mirror (e.g. standalone/Projects/Dev/axle/)
let sourceDir = standaloneDir;
const nested = (function findServer(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.name === "server.js" && e.isFile()) return dir;
    if (e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules" && e.name !== ".next") {
      const found = findServer(p);
      if (found) return found;
    }
  }
  return null;
})(standaloneDir);
if (nested) {
  for (const name of readdirSync(nested)) {
    cpSync(join(nested, name), join(dist, name), { recursive: true });
  }
} else {
  for (const name of readdirSync(standaloneDir)) {
    cpSync(join(standaloneDir, name), join(dist, name), { recursive: true });
  }
}
mkdirSync(join(dist, ".next"), { recursive: true });
cpSync(join(root, ".next", "static"), join(dist, ".next", "static"), { recursive: true });
cpSync(join(root, "public"), join(dist, "public"), { recursive: true });
if (existsSync(join(root, ".env.example"))) {
  cpSync(join(root, ".env.example"), join(dist, ".env.example"));
}
// Do not ship build-time .env (may contain secrets)
const distEnv = join(dist, ".env");
if (existsSync(distEnv)) rmSync(distEnv);

const startSh = `#!/bin/sh
cd "$(dirname "$0")"
export PORT="${"${PORT:-3000}"}"
exec node server.js
`;
writeFileSync(join(dist, "start.sh"), startSh, { mode: 0o755 });

const readme = `# Axle ${version}

First-time setup (required):
  1. cp .env.example .env
  2. Edit .env: set AXLE_PASSWORD (your login password) and JWT_SECRET (e.g. run: openssl rand -hex 32)
  3. ./start.sh

Then open http://localhost:3000 (or your server URL) and sign in.

Optional: set ANTHROPIC_API_KEY in .env to enable the AI command bar.
`;
writeFileSync(join(dist, "README.txt"), readme);

const tarball = join(root, "axle-" + version + ".tar.gz");
console.log("Creating tarball...");
run("tar", ["-czf", tarball, "-C", dist, "."], {});

console.log("Done. dist/ and " + tarball);
console.log("To run: cd dist && ./start.sh");
