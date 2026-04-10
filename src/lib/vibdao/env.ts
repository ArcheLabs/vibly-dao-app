import { z } from 'zod';
import {
  getVibdaoNetworkProfile,
  type VibdaoNetwork,
  VIBDAO_NETWORKS,
  resolveVibdaoNetwork,
} from './networks';

const resolvedServerNetwork = resolveVibdaoNetwork({
  network: process.env.VIBDAO_NETWORK,
  deployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
  localMode:
    process.env.VIBDAO_LOCAL_MODE === 'true' ||
    process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === 'true',
});
const defaultServerProfile = getVibdaoNetworkProfile(resolvedServerNetwork);

const resolvedPublicNetwork = resolveVibdaoNetwork({
  network:
    process.env.NEXT_PUBLIC_VIBDAO_NETWORK ?? process.env.VIBDAO_NETWORK,
  deployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
  localMode:
    process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === 'true' ||
    process.env.VIBDAO_LOCAL_MODE === 'true',
});
const defaultPublicProfile = getVibdaoNetworkProfile(resolvedPublicNetwork);

const serverEnvSchema = z.object({
  VIBDAO_NETWORK: z
    .enum(['local', 'paseo', 'mainnet'])
    .default(defaultServerProfile.key),
  VIBDAO_DATABASE_URL: z.string().optional(),
  VIBDAO_DB_HOST: z.string().default('127.0.0.1'),
  VIBDAO_DB_PORT: z.coerce.number().default(5432),
  VIBDAO_DB_NAME: z.string().default('vibly_dao'),
  VIBDAO_DB_NAME_LOCAL: z.string().default('vibly_dao_local'),
  VIBDAO_DB_NAME_PASEO: z.string().default('vibly_dao_paseo'),
  VIBDAO_DB_NAME_MAINNET: z.string().default('vibly_dao_mainnet'),
  VIBDAO_DB_USER: z.string().default('postgres'),
  VIBDAO_DB_PASS: z.string().default('postgres'),
  VIBDAO_DB_SCHEMA: z.string().default('web3'),
  VIBDAO_CHAIN_RPC_URL: z
    .string()
    .url()
    .default(defaultServerProfile.rpcUrl),
  VIBDAO_CHAIN_ID: z.coerce.number().default(defaultServerProfile.chainId),
  VIBDAO_CHAIN_NAME: z.string().default(defaultServerProfile.chainName),
  VIBDAO_NATIVE_TOKEN_SYMBOL: z
    .string()
    .default(defaultServerProfile.nativeTokenSymbol),
  VIBDAO_CONTRACTS_DEPLOYMENT: z
    .string()
    .default(defaultServerProfile.deployment),
  VIBDAO_CONTRACTS_DEPLOYMENT_LOCAL: z.string().default('local'),
  VIBDAO_CONTRACTS_DEPLOYMENT_PASEO: z.string().default('paseo'),
  VIBDAO_CONTRACTS_DEPLOYMENT_MAINNET: z.string().default('mainnet'),
  VIBDAO_CONTRACTS_DIR: z.string().default('./vibdao-contracts'),
});

const publicEnvSchema = z.object({
  NEXT_PUBLIC_VIBDAO_NETWORK: z
    .enum(['local', 'paseo', 'mainnet'])
    .default(defaultPublicProfile.key),
  NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL: z
    .string()
    .url()
    .default(defaultPublicProfile.rpcUrl),
  NEXT_PUBLIC_VIBDAO_CHAIN_ID: z.coerce.number().default(
    defaultPublicProfile.chainId
  ),
  NEXT_PUBLIC_VIBDAO_CHAIN_NAME: z
    .string()
    .default(defaultPublicProfile.chainName),
  NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL: z
    .string()
    .default(defaultPublicProfile.nativeTokenSymbol),
});

export const env = serverEnvSchema.parse(process.env);

export function getDefaultVibdaoNetwork(): VibdaoNetwork {
  return resolveVibdaoNetwork({
    network: process.env.VIBDAO_NETWORK,
    deployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
    localMode:
      process.env.VIBDAO_LOCAL_MODE === 'true' ||
      process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === 'true',
  });
}

export function getDatabaseName(network: VibdaoNetwork): string {
  switch (network) {
    case 'local':
      return env.VIBDAO_DB_NAME_LOCAL;
    case 'paseo':
      return env.VIBDAO_DB_NAME_PASEO;
    case 'mainnet':
      return env.VIBDAO_DB_NAME_MAINNET;
  }
}

export function getDeploymentName(network: VibdaoNetwork): string {
  switch (network) {
    case 'local':
      return env.VIBDAO_CONTRACTS_DEPLOYMENT_LOCAL;
    case 'paseo':
      return env.VIBDAO_CONTRACTS_DEPLOYMENT_PASEO;
    case 'mainnet':
      return env.VIBDAO_CONTRACTS_DEPLOYMENT_MAINNET;
  }
}

export function getNetworkProfile(network: VibdaoNetwork) {
  return getVibdaoNetworkProfile(network, {
    chainId: VIBDAO_NETWORKS[network].chainId,
    chainName: VIBDAO_NETWORKS[network].chainName,
    rpcUrl: VIBDAO_NETWORKS[network].rpcUrl,
    nativeTokenSymbol: VIBDAO_NETWORKS[network].nativeTokenSymbol,
    deployment: getDeploymentName(network),
  });
}

export function getDatabaseUrl(network: VibdaoNetwork): string {
  if (env.VIBDAO_DATABASE_URL) return env.VIBDAO_DATABASE_URL;

  const user = encodeURIComponent(env.VIBDAO_DB_USER);
  const pass = encodeURIComponent(env.VIBDAO_DB_PASS);
  const dbName = getDatabaseName(network);

  return `postgresql://${user}:${pass}@${env.VIBDAO_DB_HOST}:${env.VIBDAO_DB_PORT}/${dbName}`;
}

export function getParsedPublicEnv() {
  return publicEnvSchema.parse(process.env);
}
