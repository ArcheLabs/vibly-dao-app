import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const [, , mode, network] = process.argv;

const networkProfiles = {
  local: {
    VIBDAO_NETWORK: "local",
    NEXT_PUBLIC_VIBDAO_NETWORK: "local",
    VIBDAO_LOCAL_MODE: "true",
    NEXT_PUBLIC_VIBDAO_LOCAL_MODE: "true",
    VIBDAO_DB_NAME: "vibly_dao_local",
    VIBDAO_CHAIN_RPC_URL: "http://127.0.0.1:8545",
    VIBDAO_CHAIN_ID: "31337",
    VIBDAO_CHAIN_NAME: "VibDAO Local",
    VIBDAO_NATIVE_TOKEN_SYMBOL: "ETH",
    VIBDAO_CONTRACTS_DEPLOYMENT: "local",
    NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL: "http://127.0.0.1:8545",
    NEXT_PUBLIC_VIBDAO_CHAIN_ID: "31337",
    NEXT_PUBLIC_VIBDAO_CHAIN_NAME: "VibDAO Local",
    NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL: "ETH",
  },
  paseo: {
    VIBDAO_NETWORK: "paseo",
    NEXT_PUBLIC_VIBDAO_NETWORK: "paseo",
    VIBDAO_LOCAL_MODE: "true",
    NEXT_PUBLIC_VIBDAO_LOCAL_MODE: "true",
    VIBDAO_DB_NAME: "vibly_dao_paseo",
    VIBDAO_CHAIN_RPC_URL: "https://eth-rpc-testnet.polkadot.io/",
    VIBDAO_CHAIN_ID: "420420417",
    VIBDAO_CHAIN_NAME: "Polkadot Hub TestNet",
    VIBDAO_NATIVE_TOKEN_SYMBOL: "PAS",
    VIBDAO_CONTRACTS_DEPLOYMENT: "paseo",
    NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL: "https://eth-rpc-testnet.polkadot.io/",
    NEXT_PUBLIC_VIBDAO_CHAIN_ID: "420420417",
    NEXT_PUBLIC_VIBDAO_CHAIN_NAME: "Polkadot Hub TestNet",
    NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL: "PAS",
  },
  mainnet: {
    VIBDAO_NETWORK: "mainnet",
    NEXT_PUBLIC_VIBDAO_NETWORK: "mainnet",
    VIBDAO_LOCAL_MODE: "true",
    NEXT_PUBLIC_VIBDAO_LOCAL_MODE: "true",
    VIBDAO_DB_NAME: "vibly_dao_mainnet",
    VIBDAO_CHAIN_RPC_URL: "https://eth-rpc.polkadot.io/",
    VIBDAO_CHAIN_ID: "420420419",
    VIBDAO_CHAIN_NAME: "Polkadot Hub",
    VIBDAO_NATIVE_TOKEN_SYMBOL: "DOT",
    VIBDAO_CONTRACTS_DEPLOYMENT: "mainnet",
    NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL: "https://eth-rpc.polkadot.io/",
    NEXT_PUBLIC_VIBDAO_CHAIN_ID: "420420419",
    NEXT_PUBLIC_VIBDAO_CHAIN_NAME: "Polkadot Hub",
    NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL: "DOT",
  },
};

const commands = {
  dev: [
    "./node_modules/.bin/next",
    "dev",
    "--turbo",
  ],
  build: ["./node_modules/.bin/next", "build"],
  start: ["node", ".next/standalone/server.js"],
};

if (!(mode in commands)) {
  throw new Error(`Unsupported mode: ${mode ?? "<missing>"}`);
}

if (!(network in networkProfiles)) {
  throw new Error(`Unsupported network: ${network ?? "<missing>"}`);
}

const syncScript = path.join(process.cwd(), "scripts", "sync-vibdao-contracts.mjs");
if (fs.existsSync(syncScript)) {
  const syncResult = spawnSync("node", [syncScript, "--optional"], {
    stdio: "inherit",
    shell: false,
    env: process.env,
  });
  if (syncResult.status !== 0) {
    process.exit(syncResult.status ?? 1);
  }
}

const child = spawn(commands[mode][0], commands[mode].slice(1), {
  stdio: "inherit",
  shell: false,
  env: {
    ...process.env,
    NODE_OPTIONS: process.env.NODE_OPTIONS ?? "--max-old-space-size=4096",
    ...networkProfiles[network],
  },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
