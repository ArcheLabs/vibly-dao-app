import { useQuery } from "@tanstack/react-query";
import { getPublicClient } from "@/components/vibdao/useWallet";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

type VibdaoWalletStats = {
  balance: bigint;
  votingPower: bigint;
};

export const VIBDAO_WALLET_STATS_QK = "vibdaoWalletStats";

export function useVibdaoWalletStats(address?: `0x${string}`) {
  const { data, isFetching } = useQuery<VibdaoWalletStats>({
    enabled: isVibdaoLocalRuntimeEnabled() && Boolean(address),
    queryKey: [VIBDAO_WALLET_STATS_QK, address],
    queryFn: async () => {
      const response = await fetch("/api/vibdao/contracts", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Failed to load VibDAO contracts.");
      }

      const contracts = (await response.json()) as {
        chainId: number;
        rpcUrl: string;
        addresses: {
          vibToken: `0x${string}`;
        };
        abi: {
          vibToken: any;
        };
      };

      const client = getPublicClient(contracts.chainId, contracts.rpcUrl);
      const balance = (await client.readContract({
        address: contracts.addresses.vibToken,
        abi: contracts.abi.vibToken,
        functionName: "balanceOf",
        args: [address as `0x${string}`],
      })) as bigint;

      let votingPower = balance;
      try {
        votingPower = (await client.readContract({
          address: contracts.addresses.vibToken,
          abi: contracts.abi.vibToken,
          functionName: "getVotes",
          args: [address as `0x${string}`],
        })) as bigint;
      } catch {
        votingPower = balance;
      }

      return { balance, votingPower };
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 15_000,
  });

  return {
    data,
    isFetching,
    isPending: !data && isFetching,
  };
}
