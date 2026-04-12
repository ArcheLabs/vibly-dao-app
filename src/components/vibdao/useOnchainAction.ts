"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import toast from "react-hot-toast";
import { friendlyContractError, type FriendlyError } from "@/lib/vibdao/errors";
import { VIBDAO_WALLET_STATS_QK } from "@/hooks/useVibdaoWalletStats";
import {
  getPublicClient as getFallbackPublicClient,
  useWallet,
} from "./useWallet";

type RunActionArgs = {
  onWrite: (args: {
    account: `0x${string}`;
    walletClient: NonNullable<ReturnType<typeof useWallet>["walletClient"]>;
  }) => Promise<`0x${string}` | void>;
  onSuccess?: (receiptHash?: `0x${string}`) => Promise<void> | void;
  onError?: (friendly: FriendlyError) => void;
  switchedMessage?: string;
};

export function useOnchainAction(chainId: number, rpcUrl: string) {
  const wallet = useWallet(chainId, rpcUrl);
  const publicClient = usePublicClient({ chainId });
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);

  const run = async ({
    onWrite,
    onSuccess,
    onError,
    switchedMessage = "Network switched. Click again to continue.",
  }: RunActionArgs) => {
    setIsPending(true);
    try {
      if (!wallet.account) {
        throw new Error("Connect wallet first");
      }

      if (wallet.isWrongChain) {
        await wallet.switchToTargetChain();
        toast(switchedMessage);
        return false;
      }

      if (!wallet.walletClient) {
        throw new Error(
          "Wallet connection is not ready yet. Please try again."
        );
      }

      const account = wallet.account as `0x${string}`;
      const hash = await onWrite({
        account,
        walletClient: wallet.walletClient,
      });

      if (hash) {
        await (
          publicClient ?? getFallbackPublicClient(chainId, rpcUrl)
        ).waitForTransactionReceipt({
          hash,
        });
        await queryClient.invalidateQueries({
          queryKey: [VIBDAO_WALLET_STATS_QK],
        });
      }

      await onSuccess?.(hash);
      return true;
    } catch (error) {
      const friendly = friendlyContractError(error);
      toast.error(friendly.text);
      onError?.(friendly);
      return false;
    } finally {
      setIsPending(false);
    }
  };

  return {
    wallet,
    isPending,
    run,
  };
}
