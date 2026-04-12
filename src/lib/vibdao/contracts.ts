import fs from "node:fs";
import path from "node:path";
import type { Abi } from "viem";
import {
  env,
  getDefaultVibdaoNetwork,
  getDeploymentName,
  getNetworkProfile,
} from "./env";
import { type VibdaoNetwork, resolveActiveVibdaoNetwork } from "./networks";

type DeploymentFile = {
  chainId: number;
  rpcUrl: string;
  donationAssetType?: "erc20" | "native";
  donationAssetAddress?: `0x${string}` | null;
  donationAssetSymbol?: string;
  MockDOT?: `0x${string}` | null;
  TreasuryVault: `0x${string}`;
  FellowshipPayroll: `0x${string}`;
  VibTimelock: `0x${string}`;
  VIBVotes: `0x${string}`;
  VibGovernor: `0x${string}`;
  DonationController: `0x${string}`;
  params?: {
    initialFellows?: Array<{
      member: string;
      monthlySalary: string;
    }>;
  };
};

type ArtifactFile = {
  abi: Abi;
};

export type ClientContracts = {
  chainId: number;
  rpcUrl: string;
  donationAsset: {
    type: "erc20" | "native";
    address: `0x${string}` | null;
    symbol: string;
  };
  addresses: {
    dot: `0x${string}` | null;
    treasury: `0x${string}`;
    payroll: `0x${string}`;
    timelock: `0x${string}`;
    vibToken: `0x${string}`;
    governor: `0x${string}`;
    donationController: `0x${string}`;
  };
  abi: {
    dot: Abi;
    treasury: Abi;
    payroll: Abi;
    timelock: Abi;
    vibToken: Abi;
    governor: Abi;
    donationController: Abi;
  };
};

const cachedContracts = new Map<string, ClientContracts>();
const cachedDeployments = new Map<string, DeploymentFile>();

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

function getContractsRoot(): string {
  const configuredDir = env.VIBDAO_CONTRACTS_DIR;

  const candidates = [
    path.resolve(process.cwd(), configuredDir),
    path.resolve(process.cwd(), "..", configuredDir),
    path.resolve(process.cwd(), "..", "..", configuredDir),
    path.resolve(process.cwd(), "..", "..", "..", configuredDir),
  ];

  for (const candidate of candidates) {
    const hasDeployments = fs.existsSync(path.join(candidate, "deployments"));
    const hasAbi = fs.existsSync(path.join(candidate, "abi"));

    if (hasDeployments && hasAbi) {
      return candidate;
    }
  }

  return path.resolve(process.cwd(), configuredDir);
}

export function getClientContracts(): ClientContracts {
  const activeNetwork = resolveActiveVibdaoNetwork({
    fallbackNetwork:
      process.env.NEXT_PUBLIC_VIBDAO_NETWORK ?? process.env.VIBDAO_NETWORK,
    fallbackDeployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
    fallbackLocalMode:
      process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true" ||
      process.env.VIBDAO_LOCAL_MODE === "true",
  });
  const cacheKey = activeNetwork;
  const cached = cachedContracts.get(cacheKey);
  if (cached) return cached;

  const root = getContractsRoot();
  const fallbackNetwork = getDefaultVibdaoNetwork();
  const networkToUse = resolveReadableDeploymentNetwork(
    root,
    activeNetwork,
    fallbackNetwork
  );
  const profile = getNetworkProfile(networkToUse);
  const deployment = readJsonFile<DeploymentFile>(
    path.join(root, "deployments", `${getDeploymentName(networkToUse)}.json`)
  );
  const loadAbi = (name: string) =>
    readJsonFile<ArtifactFile>(path.join(root, "abi", `${name}.json`)).abi;

  const resolvedContracts = {
    chainId: deployment.chainId ?? profile.chainId,
    rpcUrl: profile.rpcUrl || deployment.rpcUrl,
    donationAsset: {
      type:
        deployment.donationAssetType ??
        (deployment.MockDOT ? "erc20" : "native"),
      address: deployment.donationAssetAddress ?? deployment.MockDOT ?? null,
      symbol: deployment.donationAssetSymbol ?? profile.nativeTokenSymbol,
    },
    addresses: {
      dot: deployment.MockDOT ?? null,
      treasury: deployment.TreasuryVault,
      payroll: deployment.FellowshipPayroll,
      timelock: deployment.VibTimelock,
      vibToken: deployment.VIBVotes,
      governor: deployment.VibGovernor,
      donationController: deployment.DonationController,
    },
    abi: {
      dot: loadAbi("MockDOT"),
      treasury: loadAbi("TreasuryVault"),
      payroll: loadAbi("FellowshipPayroll"),
      timelock: loadAbi("VibTimelock"),
      vibToken: loadAbi("VIBVotes"),
      governor: loadAbi("VibGovernor"),
      donationController: loadAbi("DonationController"),
    },
  };

  cachedContracts.set(cacheKey, resolvedContracts);
  return resolvedContracts;
}

export function getActiveDeploymentFile(): DeploymentFile {
  const activeNetwork = resolveActiveVibdaoNetwork({
    fallbackNetwork:
      process.env.NEXT_PUBLIC_VIBDAO_NETWORK ?? process.env.VIBDAO_NETWORK,
    fallbackDeployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
    fallbackLocalMode:
      process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true" ||
      process.env.VIBDAO_LOCAL_MODE === "true",
  });
  const cached = cachedDeployments.get(activeNetwork);
  if (cached) return cached;

  const root = getContractsRoot();
  const fallbackNetwork = getDefaultVibdaoNetwork();
  const networkToUse = resolveReadableDeploymentNetwork(
    root,
    activeNetwork,
    fallbackNetwork
  );
  const deployment = readJsonFile<DeploymentFile>(
    path.join(root, "deployments", `${getDeploymentName(networkToUse)}.json`)
  );

  cachedDeployments.set(activeNetwork, deployment);
  return deployment;
}

function resolveReadableDeploymentNetwork(
  root: string,
  activeNetwork: VibdaoNetwork,
  fallbackNetwork: VibdaoNetwork
): VibdaoNetwork {
  const attempts: VibdaoNetwork[] = [
    activeNetwork,
    fallbackNetwork,
    "paseo",
    "local",
    "mainnet",
  ].filter((network, index, array) => array.indexOf(network) === index);

  for (const network of attempts) {
    const deploymentPath = path.join(
      root,
      "deployments",
      `${getDeploymentName(network)}.json`
    );
    if (fs.existsSync(deploymentPath)) return network;
  }

  throw new Error(
    `No VibDAO deployment file found in ${path.join(root, "deployments")}`
  );
}
