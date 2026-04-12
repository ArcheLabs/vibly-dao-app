import { Pool, type QueryResultRow } from "pg";
import { getDatabaseUrl, getDefaultVibdaoNetwork } from "./env";
import { type VibdaoNetwork, resolveActiveVibdaoNetwork } from "./networks";

declare global {
  // eslint-disable-next-line no-var
  var __vibdaoPools: Map<string, Pool> | undefined;
}

const pools = global.__vibdaoPools ?? new Map<string, Pool>();

if (process.env.NODE_ENV !== "production") {
  global.__vibdaoPools = pools;
}

export function getPool(): Pool {
  const network = getRequestedNetwork();
  return getPoolForNetwork(network);
}

function getRequestedNetwork(): VibdaoNetwork {
  return resolveActiveVibdaoNetwork({
    fallbackNetwork:
      process.env.NEXT_PUBLIC_VIBDAO_NETWORK ?? process.env.VIBDAO_NETWORK,
    fallbackDeployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
    fallbackLocalMode:
      process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true" ||
      process.env.VIBDAO_LOCAL_MODE === "true",
  });
}

function getAttemptNetworks(): VibdaoNetwork[] {
  const activeNetwork = getRequestedNetwork();
  const fallbackNetwork = getDefaultVibdaoNetwork();

  return activeNetwork === fallbackNetwork
    ? [activeNetwork]
    : [activeNetwork, fallbackNetwork];
}

function getErrorCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: string }).code)
    : "";
}

async function withFallbackPool<T>(
  operation: (pool: Pool, network: VibdaoNetwork) => Promise<T>
): Promise<T> {
  const attempts = getAttemptNetworks();
  const fallbackNetwork = attempts[attempts.length - 1];
  let lastError: unknown;

  for (const network of attempts) {
    try {
      return await operation(getPoolForNetwork(network), network);
    } catch (error) {
      const code = getErrorCode(error);

      if (code !== "3D000" || network === fallbackNetwork) {
        throw error;
      }

      lastError = error;
    }
  }

  throw lastError;
}

function getPoolForNetwork(network: VibdaoNetwork): Pool {
  const connectionString = getDatabaseUrl(network);
  const existing = pools.get(connectionString);
  if (existing) return existing;

  const pool = new Pool({
    connectionString,
    max: 10,
  });

  pools.set(connectionString, pool);
  return pool;
}

export async function query<T extends QueryResultRow>(
  text: string,
  values: unknown[] = []
): Promise<T[]> {
  const result = await withFallbackPool((pool) => pool.query<T>(text, values));
  return result.rows;
}

export async function ensureAppSchema(): Promise<void> {
  await withFallbackPool(async (pool) => {
    await pool.query("create schema if not exists app");
    await pool.query(`
      create table if not exists app.proposal_metadata (
        proposal_id text primary key,
        title text not null,
        summary text,
        body text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
  });
}
