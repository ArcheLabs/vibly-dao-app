"use client";

import {
  createContext,
  useContext,
  type PropsWithChildren,
  useMemo,
} from "react";
import { useAccount } from "wagmi";
import { useVibdaoWalletStats } from "@/hooks/useVibdaoWalletStats";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

type VibdaoWalletStatsContextValue = {
  address?: `0x${string}`;
  balance: bigint;
  votingPower: bigint;
  isFetching: boolean;
  isPending: boolean;
};

const VibdaoWalletStatsContext = createContext<VibdaoWalletStatsContextValue>({
  balance: 0n,
  votingPower: 0n,
  isFetching: false,
  isPending: false,
});

export function VibdaoWalletStatsProvider({ children }: PropsWithChildren) {
  const { address } = useAccount();
  const { data, isFetching, isPending } = useVibdaoWalletStats(address);

  const value = useMemo(
    () => ({
      address,
      balance: data?.balance ?? 0n,
      votingPower: data?.votingPower ?? 0n,
      isFetching:
        isVibdaoLocalRuntimeEnabled() && Boolean(address) ? isFetching : false,
      isPending:
        isVibdaoLocalRuntimeEnabled() && Boolean(address) ? isPending : false,
    }),
    [address, data?.balance, data?.votingPower, isFetching, isPending]
  );

  return (
    <VibdaoWalletStatsContext.Provider value={value}>
      {children}
    </VibdaoWalletStatsContext.Provider>
  );
}

export function useVibdaoWalletStatsContext() {
  return useContext(VibdaoWalletStatsContext);
}
