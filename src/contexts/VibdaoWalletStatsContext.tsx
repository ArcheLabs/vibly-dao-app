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
};

const VibdaoWalletStatsContext = createContext<VibdaoWalletStatsContextValue>({
  balance: 0n,
  votingPower: 0n,
  isFetching: false,
});

export function VibdaoWalletStatsProvider({
  children,
}: PropsWithChildren) {
  const { address } = useAccount();
  const { data, isFetching } = useVibdaoWalletStats(address);

  const value = useMemo(
    () => ({
      address,
      balance: data?.balance ?? 0n,
      votingPower: data?.votingPower ?? 0n,
      isFetching:
        isVibdaoLocalRuntimeEnabled() && Boolean(address) ? isFetching : false,
    }),
    [address, data?.balance, data?.votingPower, isFetching]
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
