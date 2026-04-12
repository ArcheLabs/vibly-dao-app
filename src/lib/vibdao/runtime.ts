import type { DaoSlug } from "@prisma/client";
import { TENANT_NAMESPACES, ZERO_ADDRESS } from "@/lib/constants";
import type {
  TenantContracts,
  TenantNamespace,
  TenantToken,
} from "@/lib/types";
import { TenantContract } from "@/lib/tenant/tenantContract";
import { TenantUI } from "@/lib/tenant/tenantUI";
import { createTokenContract } from "@/lib/tokenUtils";
import optimismLogo from "@/assets/tenant/optimism_logo.svg";
import optimismHero from "@/assets/tenant/optimism_hero.svg";
import successImage from "@/assets/tenant/optimism_success.svg";
import pendingImage from "@/assets/tenant/optimism_pending.svg";
import delegateImage from "@/assets/tenant/optimism_delegate.svg";
import { publicEnv } from "./public-env";
import {
  getVibdaoChain,
  getVibdaoNetworkProfile,
  resolveActiveVibdaoNetwork,
} from "./networks";

export type VibdaoLocalCapabilities = {
  supportsForum: boolean;
  supportsForumRbac: boolean;
  supportsEns: boolean;
  supportsEfp: boolean;
  supportsDrafts: boolean;
  supportsAdvancedDelegation: boolean;
  supportsAuthorityChains: boolean;
  supportsTokenBalanceReads: boolean;
};

export type TenantRuntime = {
  isVibdaoLocal: boolean;
  capabilities: VibdaoLocalCapabilities;
};

const noopProvider = {
  getBlock: async () => ({
    number: 0,
    timestamp: Math.floor(Date.now() / 1000),
  }),
  getBlockNumber: async () => 0,
} as any;

function createNoopContract() {
  return {
    balanceOf: async () => 0n,
    getVotes: async () => 0n,
  } as any;
}

function createLocalUI(localToken: TenantToken) {
  return new TenantUI({
    title: "VibDAO Governance",
    logo: optimismLogo,
    pages: [
      {
        route: "/",
        title: "VibDAO governance",
        description: "DAO workflows backed by the Vibly contracts and indexer.",
        hero: optimismHero,
        meta: {
          title: "VibDAO Governance",
          description:
            "DAO workflows backed by the Vibly contracts and indexer.",
          imageTitle: "VibDAO Governance",
          imageDescription:
            "DAO workflows backed by the Vibly contracts and indexer.",
        },
      },
      {
        route: "proposals",
        title: "VibDAO proposals",
        description: "Review, create, and execute VibDAO governance proposals.",
        hero: optimismHero,
        meta: {
          title: "VibDAO Proposals",
          description: "Review and manage VibDAO governance proposals.",
          imageTitle: "VibDAO Proposals",
          imageDescription: "Review and manage VibDAO governance proposals.",
        },
      },
      {
        route: "delegates",
        title: "VibDAO delegates",
        description: "Explore governance participants and their activity.",
        hero: optimismHero,
        meta: {
          title: "VibDAO Delegates",
          description: "Explore governance participants and their activity.",
          imageTitle: "VibDAO Delegates",
          imageDescription:
            "Explore governance participants and their activity.",
        },
      },
    ],
    tokens: [localToken],
    tacticalStrings: {
      myBalance: "My VIB balance",
    },
    assets: {
      success: successImage,
      pending: pendingImage,
      delegate: delegateImage,
    },
    customization: {
      primary: "0 0 0",
      secondary: "64 64 64",
      tertiary: "115 115 115",
      neutral: "255 255 255",
      wash: "255 255 255",
      line: "229 229 229",
      positive: "97 209 97",
      negative: "226 54 54",
      brandPrimary: "0 0 0",
      brandSecondary: "255 255 255",
      tokenAmountFont: "font-chivoMono",
    },
    toggles: [
      { name: "proposals", enabled: true },
      { name: "delegates", enabled: true },
      { name: "proposal-lifecycle", enabled: true },
      { name: "delegation-encouragement", enabled: false },
      { name: "forums", enabled: false },
      { name: "email-subscriptions", enabled: false },
      { name: "show-ens-text-records", enabled: false },
      { name: "show-efp-stats", enabled: false },
      { name: "show-delegate-badges", enabled: false },
      { name: "staking", enabled: false },
      { name: "retropgf", enabled: false },
      { name: "grants", enabled: false },
      { name: "info", enabled: false },
      { name: "coming-soon", enabled: false },
      { name: "use-archive-for-proposals", enabled: false },
      { name: "use-archive-for-proposal-details", enabled: false },
      { name: "include-nonivotes", enabled: false },
    ],
  });
}

const localCapabilities: VibdaoLocalCapabilities = {
  supportsForum: false,
  supportsForumRbac: false,
  supportsEns: false,
  supportsEfp: false,
  supportsDrafts: false,
  supportsAdvancedDelegation: false,
  supportsAuthorityChains: false,
  supportsTokenBalanceReads: false,
};

const localRuntime: TenantRuntime = {
  isVibdaoLocal: true,
  capabilities: localCapabilities,
};

const defaultRuntime: TenantRuntime = {
  isVibdaoLocal: false,
  capabilities: {
    supportsForum: true,
    supportsForumRbac: true,
    supportsEns: true,
    supportsEfp: true,
    supportsDrafts: true,
    supportsAdvancedDelegation: true,
    supportsAuthorityChains: true,
    supportsTokenBalanceReads: true,
  },
};

export function isVibdaoLocalRuntimeEnabled(): boolean {
  return (
    process.env.VIBDAO_LOCAL_MODE === "true" ||
    process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true" ||
    publicEnv.NEXT_PUBLIC_VIBDAO_LOCAL_MODE
  );
}

export function getTenantRuntime(): TenantRuntime {
  return isVibdaoLocalRuntimeEnabled() ? localRuntime : defaultRuntime;
}

export function getVibdaoLocalTenantConfig(): {
  namespace: TenantNamespace;
  slug: DaoSlug;
  token: TenantToken;
  contracts: TenantContracts;
  ui: TenantUI;
  brandName: string;
  runtime: TenantRuntime;
  isProd: boolean;
} {
  const activeProfile = getVibdaoNetworkProfile(
    resolveActiveVibdaoNetwork({
      fallbackNetwork: publicEnv.NEXT_PUBLIC_VIBDAO_NETWORK,
      fallbackDeployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
      fallbackLocalMode: publicEnv.NEXT_PUBLIC_VIBDAO_LOCAL_MODE,
    }),
    {
      chainId: publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_ID,
      chainName: publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME,
      rpcUrl: publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL,
      nativeTokenSymbol: publicEnv.NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL,
      deployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
    }
  );
  const localChain = getVibdaoChain(activeProfile);
  const localToken: TenantToken = {
    name: "Vibly Voting",
    symbol: "VIB",
    decimals: 18,
    address: ZERO_ADDRESS,
    chainId: activeProfile.chainId,
  };
  const localContracts: TenantContracts = {
    token: createTokenContract({
      abi: [],
      address: ZERO_ADDRESS,
      chain: localChain,
      contract: createNoopContract(),
      provider: noopProvider,
      type: "erc20",
    }),
    governor: new TenantContract({
      abi: [],
      address: ZERO_ADDRESS as `0x${string}`,
      chain: localChain,
      contract: createNoopContract(),
      provider: noopProvider,
    }),
    timelock: new TenantContract({
      abi: [],
      address: ZERO_ADDRESS as `0x${string}`,
      chain: localChain,
      contract: createNoopContract(),
      provider: noopProvider,
    }),
    providerForTime: noopProvider,
    chainForTime: localChain,
  };

  return {
    namespace: TENANT_NAMESPACES.OPTIMISM,
    slug: "OP",
    token: localToken,
    contracts: localContracts,
    ui: createLocalUI(localToken),
    brandName: "VibDAO",
    runtime: localRuntime,
    isProd: activeProfile.key === "mainnet",
  };
}
