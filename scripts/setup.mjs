#!/usr/bin/env node
/**
 * Interactive setup: create .env with AXLE_PASSWORD and JWT_SECRET.
 * Run: npm run setup
 */
import { createInterface } from "readline";
import { randomBytes } from "crypto";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const envPath = join(root, ".env");
const examplePath = join(root, ".env.example");

function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve((answer || "").trim());
    });
  });
}

function parseEnv(content) {
  const out = {};
  for (const line of content.split("\n")) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

function serializeEnv(obj) {
  const order = [
    "AXLE_PASSWORD",
    "JWT_SECRET",
    "ANTHROPIC_API_KEY",
    "ANYTHINGLLM_API_KEY",
    "GITHUB_TOKEN",
    "SLACK_BOT_TOKEN",
    "NEXTAUTH_URL",
  ];
  const lines = [];
  const seen = new Set();
  for (const key of order) {
    if (obj[key] !== undefined) {
      lines.push(`${key}=${obj[key] === "" ? "" : String(obj[key])}`);
      seen.add(key);
    }
  }
  for (const key of Object.keys(obj)) {
    if (!seen.has(key)) lines.push(`${key}=${obj[key] === "" ? "" : String(obj[key])}`);
  }
  return lines.join("\n") + "\n";
}

async function main() {
  let env = {};
  if (existsSync(envPath)) {
    env = parseEnv(readFileSync(envPath, "utf8"));
    if (env.AXLE_PASSWORD && env.JWT_SECRET) {
      console.log("Axle is already configured (.env has AXLE_PASSWORD and JWT_SECRET).");
      console.log("To reconfigure, remove .env and run npm run setup again.");
      process.exit(0);
    }
  } else if (existsSync(examplePath)) {
    env = parseEnv(readFileSync(examplePath, "utf8"));
  }

  console.log("Axle setup\n");

  const password = await ask("Login password (AXLE_PASSWORD): ");
  if (!password) {
    console.log("Password is required. Exiting.");
    process.exit(1);
  }
  env.AXLE_PASSWORD = password;

  if (!env.JWT_SECRET) {
    env.JWT_SECRET = randomBytes(32).toString("hex");
    console.log("Generated JWT_SECRET.");
  }

  writeFileSync(envPath, serializeEnv(env));
  console.log("\nWrote .env.");
  console.log("\nNext: npm run dev");
  console.log("Then open http://localhost:3000 and sign in with your password.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
