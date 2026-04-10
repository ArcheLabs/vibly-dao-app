import { defineChain } from "viem";

export type VibdaoNetwork = "local" | "paseo" | "mainnet";

export type VibdaoNetworkProfile = {
  key: VibdaoNetwork;
  label: string;
  chainId: number;
  chainName: string;
  rpcUrl: string;
  nativeTokenSymbol: string;
  deployment: string;
  explorerUrl?: string;
  isLocal: boolean;
};

export const VIBDAO_NETWORK_COOKIE = "vibdao_network";

export const VIBDAO_NETWORKS: Record<VibdaoNetwork, VibdaoNetworkProfile> = {
  local: {
    key: "local",
    label: "Local",
    chainId: 31337,
    chainName: "VibDAO Local",
    rpcUrl: "http://127.0.0.1:8545",
    nativeTokenSymbol: "ETH",
    deployment: "local",
    isLocal: true,
  },
  paseo: {
    key: "paseo",
    label: "Paseo",
    chainId: 420420417,
    chainName: "Polkadot Hub TestNet",
    rpcUrl: "https://eth-rpc-testnet.polkadot.io/",
    nativeTokenSymbol: "PAS",
    deployment: "paseo",
    explorerUrl: "https://blockscout-testnet.polkadot.io/",
    isLocal: false,
  },
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    chainId: 420420419,
    chainName: "Polkadot Hub",
    rpcUrl: "https://eth-rpc.polkadot.io/",
    nativeTokenSymbol: "DOT",
    deployment: "mainnet",
    explorerUrl: "https://blockscout.polkadot.io/",
    isLocal: false,
  },
};

export const VIBDAO_NETWORK_ORDER: VibdaoNetwork[] = [
  "local",
  "paseo",
  "mainnet",
];

export function getImplicitVibdaoNetwork(options?: {
  localMode?: boolean;
}): VibdaoNetwork {
  if (process.env.NODE_ENV === "production") {
    return "mainnet";
  }

  if (options?.localMode) {
    return "local";
  }

  return "paseo";
}

export function parseVibdaoNetwork(
  value: string | undefined | null
): VibdaoNetwork | null {
  if (!value) return null;
  if (value === "local" || value === "paseo" || value === "mainnet") {
    return value;
  }
  return null;
}

export function resolveVibdaoNetwork(options?: {
  network?: string | null;
  deployment?: string | null;
  localMode?: boolean;
}): VibdaoNetwork {
  const explicit = parseVibdaoNetwork(options?.network);
  if (explicit) return explicit;

  const deployment = options?.deployment ?? null;
  if (deployment === "local") return "local";
  if (deployment === "paseo") return "paseo";
  if (deployment === "mainnet") return "mainnet";

  if (process.env.NODE_ENV === "production") {
    return "mainnet";
  }

  if (options?.localMode) return "local";

  return getImplicitVibdaoNetwork({ localMode: options?.localMode });
}

export function getVibdaoNetworkProfile(
  network: VibdaoNetwork,
  overrides?: Partial<
    Pick<
      VibdaoNetworkProfile,
      "chainId" | "chainName" | "rpcUrl" | "nativeTokenSymbol" | "deployment"
    >
  >
): VibdaoNetworkProfile {
  return {
    ...VIBDAO_NETWORKS[network],
    ...overrides,
  };
}

export function getVibdaoChain(profile: VibdaoNetworkProfile) {
  return defineChain({
    id: profile.chainId,
    name: profile.chainName,
    nativeCurrency: {
      name: profile.nativeTokenSymbol,
      symbol: profile.nativeTokenSymbol,
      decimals: 18,
    },
    rpcUrls: {
      default: { http: [profile.rpcUrl] },
      public: { http: [profile.rpcUrl] },
    },
    blockExplorers: profile.explorerUrl
      ? {
          default: {
            name: profile.label,
            url: profile.explorerUrl,
          },
        }
      : undefined,
  });
}

function readCookieFromDocument(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${escaped}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : null;
}

function readCookieFromServer(name: string): string | null {
  if (typeof window !== "undefined") return null;

  try {
    const req = eval("require");
    const { cookies } = req("next/headers");
    const store = cookies();
    return store.get(name)?.value ?? null;
  } catch {
    return null;
  }
}

export function getStoredVibdaoNetwork(): VibdaoNetwork | null {
  return parseVibdaoNetwork(
    readCookieFromDocument(VIBDAO_NETWORK_COOKIE) ??
      readCookieFromServer(VIBDAO_NETWORK_COOKIE)
  );
}

export function resolveActiveVibdaoNetwork(options?: {
  fallbackNetwork?: string | null;
  fallbackDeployment?: string | null;
  fallbackLocalMode?: boolean;
}): VibdaoNetwork {
  const stored = getStoredVibdaoNetwork();
  if (stored) return stored;

  return resolveVibdaoNetwork({
    network: options?.fallbackNetwork,
    deployment: options?.fallbackDeployment,
    localMode: options?.fallbackLocalMode,
  });
}
