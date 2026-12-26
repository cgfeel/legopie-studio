#!/usr/bin/env node

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as tar from "tar";

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const command = args[0];

const envFile = join(process.cwd(), ".env");
if (existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    console.error(
      `Could not load ${envFile}: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}

function readOption(name, fallback) {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  return args[index + 1] ?? fallback;
}

function printHelp() {
  console.log(`Legopie Studio

Usage:
  legopie web [--port 3000] [--host 127.0.0.1] [--no-open]

The web command starts the local single-user studio.

The command reads .env from the current working directory when present.`);
}

if (!command || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}

if (command !== "web") {
  console.error(`Unknown command: ${command}\n`);
  printHelp();
  process.exit(1);
}

const port = readOption("--port", process.env.LEGOPIE_PORT ?? process.env.PORT ?? "3000");
const host = readOption("--host", process.env.LEGOPIE_HOST ?? "127.0.0.1");
const shouldOpen = !args.includes("--no-open");
const serverPath = await resolveServerPath();

async function runtimeVersion() {
  try {
    const packageJson = JSON.parse(
      await readFile(join(packageRoot, "package.json"), "utf8"),
    );
    return typeof packageJson.version === "string" ? packageJson.version : "development";
  } catch {
    return "development";
  }
}

async function resolveServerPath() {
  const directPath = join(packageRoot, "dist", "server", "apps", "client", "server.js");
  if (existsSync(directPath)) return directPath;

  const tarPath = join(packageRoot, "runtime", "server.tar.gz");
  if (!existsSync(tarPath)) {
    console.error(
      "The Legopie runtime is missing. Reinstall the package or run `pnpm build`.",
    );
    process.exit(1);
  }

  const version = await runtimeVersion();
  const runtimeRoot =
    process.env.LEGOPIE_RUNTIME_DIR ?? join(homedir(), ".legopie", "runtime", version);
  const extractedServer = join(runtimeRoot, "apps", "client", "server.js");
  if (existsSync(extractedServer)) return extractedServer;

  console.log(`Preparing Legopie Studio ${version} runtime...`);
  const tempRoot = `${runtimeRoot}.tmp-${process.pid}`;
  await rm(tempRoot, { recursive: true, force: true });
  await mkdir(tempRoot, { recursive: true });
  try {
    await tar.x({ file: tarPath, cwd: tempRoot, strict: true });
    if (!existsSync(join(tempRoot, "apps", "client", "server.js"))) {
      throw new Error("runtime archive did not contain the studio server");
    }
    await rm(runtimeRoot, { recursive: true, force: true });
    await rename(tempRoot, runtimeRoot);
  } catch (error) {
    await rm(tempRoot, { recursive: true, force: true });
    console.error(
      `Could not prepare the Legopie runtime: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
  return extractedServer;
}

const urlHost = host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;
const url = `http://${urlHost}:${port}`;
const child = spawn(process.execPath, [serverPath], {
  cwd: dirname(serverPath),
  env: {
    ...process.env,
    HOSTNAME: host,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
    PORT: String(port),
    LEGOPIE_PROFILE: process.env.LEGOPIE_PROFILE ?? "local",
  },
  stdio: "inherit",
});

let opened = false;

function openBrowser(target) {
  if (!shouldOpen || opened) return;
  opened = true;

  const platform = process.platform;
  let opener;
  let openerArgs;

  if (platform === "darwin") {
    opener = "open";
    openerArgs = [target];
  } else if (platform === "win32") {
    opener = "cmd";
    openerArgs = ["/c", "start", "", target];
  } else {
    opener = "xdg-open";
    openerArgs = [target];
  }

  try {
    const browser = spawn(opener, openerArgs, {
      detached: true,
      stdio: "ignore",
    });
    browser.on("error", () => {});
    browser.unref();
  } catch {
    // Opening a browser is a convenience; a headless server must still work.
  }
}

console.log(`Legopie Studio → ${url}`);

const openTimer = setTimeout(() => openBrowser(url), 700);
openTimer.unref();

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on("error", (error) => {
  console.error(`Failed to start Legopie Studio: ${error.message}`);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  clearTimeout(openTimer);
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
