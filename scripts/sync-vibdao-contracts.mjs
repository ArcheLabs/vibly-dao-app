import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";

const appRoot = process.cwd();
const isOptional = process.argv.includes("--optional");

for (const envFile of [
  path.join(appRoot, ".env"),
  path.join(appRoot, ".env.local"),
]) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile, override: false });
  }
}

const sourceRoot = path.resolve(
  appRoot,
  process.env.VIBDAO_CONTRACTS_SOURCE_DIR || "../vibly-dao-contracts"
);
const targetRoot = path.resolve(
  appRoot,
  process.env.VIBDAO_CONTRACTS_DIR || "./vibdao-contracts"
);

const pathsToCopy = ["abi", "deployments"];
const sourceCompileScript = path.join(sourceRoot, "scripts", "compile.mjs");
const sourceAbiRoot = path.join(sourceRoot, "abi");

function ensureDirExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

const resolvedPaths = pathsToCopy.map((relativePath) => ({
  relativePath,
  sourcePath: path.join(sourceRoot, relativePath),
  targetPath: path.join(targetRoot, relativePath),
}));

if (!fs.existsSync(sourceAbiRoot) && fs.existsSync(sourceCompileScript)) {
  const compileResult = spawnSync(process.execPath, ["scripts/compile.mjs"], {
    cwd: sourceRoot,
    stdio: "inherit",
    env: process.env,
  });

  if (compileResult.status !== 0) {
    if (isOptional) {
      process.stdout.write(
        `Skipping VibDAO contract sync because source compile failed in ${sourceRoot}\n`
      );
      process.exit(0);
    }
    process.exit(compileResult.status ?? 1);
  }
}

for (const { sourcePath } of resolvedPaths) {
  if (!fs.existsSync(sourcePath)) {
    if (isOptional) {
      process.stdout.write(
        `Skipping VibDAO contract sync because source path is missing: ${sourcePath}\n`
      );
      process.exit(0);
    }
    throw new Error(`Missing source path: ${sourcePath}`);
  }
}

for (const { sourcePath, targetPath } of resolvedPaths) {
  ensureDirExists(path.dirname(targetPath));
  fs.rmSync(targetPath, { recursive: true, force: true });
  fs.cpSync(sourcePath, targetPath, { recursive: true });
}

process.stdout.write(
  `Synced VibDAO contracts from ${sourceRoot} to ${targetRoot}\n`
);
