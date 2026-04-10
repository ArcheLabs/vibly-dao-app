import { useQuery } from "@tanstack/react-query";
import { getPublicClient as getVibdaoPublicClient } from "@/components/vibdao/useWallet";
import { useVibdaoWalletStatsContext } from "@/contexts/VibdaoWalletStatsContext";
import Tenant from "@/lib/tenant/tenant";
import { getPublicClient } from "@/lib/viem";
import { TENANT_NAMESPACES } from "@/lib/constants";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

export const VOTES_QK = "proposalThreshold";

export const useGetVotes = ({
  address,
  blockNumber,
  enabled,
}: {
  address: `0x${string}`;
  blockNumber: bigint;
  enabled: boolean;
}) => {
  const vibdaoWalletStats = useVibdaoWalletStatsContext();
  const client = getPublicClient();

  const { contracts, namespace } = Tenant.current();

  const res = useQuery({
    enabled: enabled,
    queryKey: [VOTES_QK, address, blockNumber.toString()],
    queryFn: async () => {
      if (isVibdaoLocalRuntimeEnabled()) {
        if (
          vibdaoWalletStats.address &&
          vibdaoWalletStats.address.toLowerCase() === address.toLowerCase()
        ) {
          return vibdaoWalletStats.votingPower;
        }

        const response = await fetch("/api/vibdao/contracts", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Failed to load VibDAO contracts.");
        }

        const vibdaoContracts = (await response.json()) as {
          chainId: number;
          rpcUrl: string;
          addresses: {
            vibToken: `0x${string}`;
          };
          abi: {
            vibToken: any;
          };
        };

        return (await getVibdaoPublicClient(
          vibdaoContracts.chainId,
          vibdaoContracts.rpcUrl
        ).readContract({
          address: vibdaoContracts.addresses.vibToken,
          abi: vibdaoContracts.abi.vibToken,
          functionName: "getVotes",
          args: [address],
        })) as bigint;
      }

      let votes: bigint;
      if (namespace === TENANT_NAMESPACES.UNISWAP) {
        votes = (await client.readContract({
          abi: contracts.token.abi,
          address: contracts.token.address as `0x${string}`,
          functionName: "getPriorVotes",
          args: [address, blockNumber ? blockNumber - BigInt(1) : BigInt(0)],
        })) as unknown as bigint;
      } else {
        votes = (await client.readContract({
          abi: contracts.governor.abi,
          address: contracts.governor.address as `0x${string}`,
          functionName: "getVotes",
          args: [address, blockNumber ? blockNumber - BigInt(1) : BigInt(0)],
        })) as unknown as bigint;
      }

      return votes;
    },
    refetchOnWindowFocus: true,
  });

  return { ...res };
};
