import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import dotenv from "dotenv";

const projectRoot = process.cwd();
const standaloneRoot = path.join(projectRoot, ".next", "standalone");
const standaloneStaticRoot = path.join(standaloneRoot, ".next", "static");
const standalonePublicRoot = path.join(standaloneRoot, "public");
const standaloneContractsRoot = path.join(standaloneRoot, "vibdao-contracts");
const sourceStaticRoot = path.join(projectRoot, ".next", "static");
const sourcePublicRoot = path.join(projectRoot, "public");
const sourceContractsRoot = path.join(projectRoot, "vibdao-contracts");
const sourceDeploymentsRoot = path.join(sourceContractsRoot, "deployments");
const sourceAbiRoot = path.join(sourceContractsRoot, "abi");
const serverEntry = path.join(standaloneRoot, "server.js");
const nextCliEntry = path.join(
  projectRoot,
  "node_modules",
  "next",
  "dist",
  "bin",
  "next"
);
const envFiles = [
  path.join(projectRoot, ".env"),
  path.join(projectRoot, ".env.local"),
];

for (const envFile of envFiles) {
  if (fs.existsSync(envFile)) {
    dotenv.config({
      path: envFile,
      override: false,
    });
  }
}

function trySyncContractsFromSource() {
  const syncScript = path.join(projectRoot, "scripts", "sync-vibdao-contracts.mjs");
  if (!fs.existsSync(syncScript)) return;

  const result = spawnSync(process.execPath, [syncScript, "--optional"], {
    stdio: "inherit",
    cwd: projectRoot,
    env: process.env,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function ensureExists(targetPath, label) {
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Missing ${label} at ${targetPath}. Run npm run build first.`);
  }
}

function ensureContractsSynced() {
  if (!fs.existsSync(sourceDeploymentsRoot) || !fs.existsSync(sourceAbiRoot)) {
    throw new Error(
      `Missing VibDAO contract artifacts in ${sourceContractsRoot}. Run npm run contracts:sync first.`
    );
  }
}

function syncDirectory(source, destination) {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.rmSync(destination, { recursive: true, force: true });
  fs.cpSync(source, destination, { recursive: true });
}

trySyncContractsFromSource();

ensureExists(sourceStaticRoot, "Next static assets");
ensureContractsSynced();

let command = "node";
let args;

if (fs.existsSync(standaloneRoot) && fs.existsSync(serverEntry)) {
  syncDirectory(sourceStaticRoot, standaloneStaticRoot);
  syncDirectory(sourcePublicRoot, standalonePublicRoot);
  syncDirectory(sourceContractsRoot, standaloneContractsRoot);
  args = [serverEntry];
} else {
  process.stdout.write(
    "Standalone output was not generated; falling back to `next start`.\n"
  );
  ensureExists(nextCliEntry, "Next CLI");
  args = [nextCliEntry, "start"];
}

const child = spawn(command, args, {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
