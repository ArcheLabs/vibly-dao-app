import fs from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import {
  env,
  getDatabaseName,
  getDeploymentName,
  getNetworkProfile,
} from './env';
import {
  type VibdaoNetwork,
  VIBDAO_NETWORK_ORDER,
} from './networks';

export type VibdaoNetworkStatus = {
  network: VibdaoNetwork;
  ready: boolean;
  reasons: string[];
};

function getContractsRoot(): string {
  const configuredDir = env.VIBDAO_CONTRACTS_DIR;
  const candidates = [
    path.resolve(process.cwd(), configuredDir),
    path.resolve(process.cwd(), '..', configuredDir),
    path.resolve(process.cwd(), '..', '..', configuredDir),
    path.resolve(process.cwd(), '..', '..', '..', configuredDir),
  ];

  for (const candidate of candidates) {
    const hasDeployments = fs.existsSync(path.join(candidate, 'deployments'));
    const hasAbi = fs.existsSync(path.join(candidate, 'abi'));
    if (hasDeployments && hasAbi) return candidate;
  }

  return path.resolve(process.cwd(), configuredDir);
}

function hasDeployment(network: VibdaoNetwork): boolean {
  const root = getContractsRoot();
  const deploymentPath = path.join(
    root,
    'deployments',
    `${getDeploymentName(network)}.json`
  );
  return fs.existsSync(deploymentPath);
}

function getAdminDatabaseUrl(): string {
  const user = encodeURIComponent(env.VIBDAO_DB_USER);
  const pass = encodeURIComponent(env.VIBDAO_DB_PASS);
  return `postgresql://${user}:${pass}@${env.VIBDAO_DB_HOST}:${env.VIBDAO_DB_PORT}/postgres`;
}

async function hasDatabase(network: VibdaoNetwork): Promise<boolean> {
  if (env.VIBDAO_DATABASE_URL) return true;

  const client = new Client({
    connectionString: getAdminDatabaseUrl(),
  });

  try {
    await client.connect();
    const result = await client.query<{ exists: boolean }>(
      'select exists(select 1 from pg_database where datname = $1) as "exists"',
      [getDatabaseName(network)]
    );
    return Boolean(result.rows[0]?.exists);
  } catch {
    return false;
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function hasRpc(network: VibdaoNetwork): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch(getNetworkProfile(network).rpcUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        id: 1,
        jsonrpc: '2.0',
        method: 'eth_chainId',
        params: [],
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) return false;
    const payload = (await response.json()) as { result?: string };
    return typeof payload.result === 'string' && payload.result.length > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getVibdaoNetworkStatuses(): Promise<VibdaoNetworkStatus[]> {
  const statuses: VibdaoNetworkStatus[] = [];

  for (const network of VIBDAO_NETWORK_ORDER) {
    const reasons: string[] = [];

    if (!hasDeployment(network)) {
      reasons.push('missing deployment');
    }

    if (!(await hasDatabase(network))) {
      reasons.push('missing database');
    }

    if (!(await hasRpc(network))) {
      reasons.push('rpc unavailable');
    }

    statuses.push({
      network,
      ready: reasons.length === 0,
      reasons,
    });
  }

  return statuses;
}
