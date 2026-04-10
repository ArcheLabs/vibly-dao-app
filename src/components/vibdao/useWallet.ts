"use client";

import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  http,
} from "viem";
import { useAccount, useSwitchChain, useWalletClient } from "wagmi";
import { publicEnv } from "@/lib/vibdao/public-env";
import {
  getVibdaoNetworkProfile,
  resolveVibdaoNetwork,
} from "@/lib/vibdao/networks";

type EthereumProvider = {
  request(args: {
    method: string;
    params?: unknown[] | Record<string, unknown>;
  }): Promise<unknown>;
  on?(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

function toHexChainId(chainId: number): `0x${string}` {
  return `0x${chainId.toString(16)}`;
}

function getErrorCode(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: number }).code;
    return typeof code === "number" ? code : undefined;
  }
  return undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function getCandidateRpcUrls(rpcUrl: string): string[] {
  const urls = new Set([rpcUrl]);

  if (rpcUrl.includes("127.0.0.1")) {
    urls.add(rpcUrl.replace("127.0.0.1", "localhost"));
  }

  if (rpcUrl.includes("localhost")) {
    urls.add(rpcUrl.replace("localhost", "127.0.0.1"));
  }

  return Array.from(urls);
}

function shouldTryAddChain(error: unknown): boolean {
  const code = getErrorCode(error);
  if (code === 4902) return true;

  const message = getErrorMessage(error).toLowerCase();
  return (
    code === -32603 ||
    code === -32000 ||
    message.includes("unknown chain") ||
    message.includes("unrecognized chain") ||
    message.includes("chain not added") ||
    message.includes("chain has not been added") ||
    message.includes("does not have the chain") ||
    message.includes("missing chain") ||
    message.includes("unsupported chain")
  );
}

export function createLocalChain(chainId: number, rpcUrl: string) {
  const profile = getVibdaoNetworkProfile(
    resolveVibdaoNetwork({
      network: publicEnv.NEXT_PUBLIC_VIBDAO_NETWORK,
      deployment: process.env.NEXT_PUBLIC_VIBDAO_CONTRACTS_DEPLOYMENT,
      localMode: publicEnv.NEXT_PUBLIC_VIBDAO_LOCAL_MODE,
    }),
    {
      chainId,
      chainName: publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME,
      rpcUrl,
      nativeTokenSymbol: publicEnv.NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL,
    }
  );

  return defineChain({
    id: chainId,
    name: profile.chainName,
    nativeCurrency: {
      name: profile.nativeTokenSymbol,
      symbol: profile.nativeTokenSymbol,
      decimals: 18,
    },
    rpcUrls: {
      default: {
        http: getCandidateRpcUrls(rpcUrl),
      },
    },
  });
}

export function useWallet(chainId: number, rpcUrl: string) {
  const { address, chainId: currentChainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { data: walletClient } = useWalletClient({ chainId });

  const ensureTargetChain = async (provider: EthereumProvider) => {
    const targetChainHex = toHexChainId(chainId);
    const currentChainHex = (await provider.request({
      method: "eth_chainId",
    })) as string;

    if (currentChainHex === targetChainHex) {
      return;
    }

    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: targetChainHex }],
      });
    } catch (err: unknown) {
      if (!shouldTryAddChain(err)) {
        throw err;
      }

      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
              chainId: targetChainHex,
              chainName: publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME,
              nativeCurrency: {
                name: publicEnv.NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL,
                symbol: publicEnv.NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL,
                decimals: 18,
              },
              rpcUrls: getCandidateRpcUrls(rpcUrl),
              blockExplorerUrls: [],
          },
        ],
      });

      const refreshedChainHex = (await provider.request({
        method: "eth_chainId",
      })) as string;

      if (refreshedChainHex !== targetChainHex) {
        await provider.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: targetChainHex }],
        });
      }
    }
  };

  const connect = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("No injected wallet found");

    await provider.request({
      method: "eth_requestAccounts",
    });

    await ensureTargetChain(provider);
  };

  const switchToTargetChain = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("No injected wallet found");

    try {
      await switchChainAsync({ chainId });
    } catch {
      await ensureTargetChain(provider);
    }
  };

  const disconnect = async () => {
    const provider = window.ethereum;
    if (!provider) throw new Error("No injected wallet found");

    try {
      await provider.request({
        method: "wallet_revokePermissions",
        params: [{ eth_accounts: {} }],
      });
    } catch {
      // Not every wallet supports revoking site permissions. We still clear
      // local UI state so the app can return to a signed-out state.
    }
  };

  return {
    account: address ?? null,
    chainId: currentChainId,
    walletClient,
    hasProvider: typeof window !== "undefined" && Boolean(window.ethereum),
    isWrongChain: currentChainId != null && currentChainId !== chainId,
    connect,
    switchToTargetChain,
    disconnect,
  };
}

export function getInjectedWalletClient(
  chainId: number,
  rpcUrl: string,
  account?: `0x${string}` | null
) {
  if (!window.ethereum) throw new Error("No injected wallet found");

  return createWalletClient({
    account: account ?? undefined,
    chain: createLocalChain(chainId, rpcUrl),
    transport: custom(window.ethereum),
  });
}

export function getPublicClient(chainId: number, rpcUrl: string) {
  return createPublicClient({
    chain: createLocalChain(chainId, rpcUrl),
    transport: http(rpcUrl),
  });
}
