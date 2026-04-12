"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConnectKitButton } from "connectkit";
import { createPublicClient, formatEther, http } from "viem";
import { useAccount, useSwitchChain } from "wagmi";
import toast from "react-hot-toast";
import { UpdatedButton } from "@/components/Button";
import { useVibdaoWalletStatsContext } from "@/contexts/VibdaoWalletStatsContext";

type ContractsPayload = {
  chainId: number;
  rpcUrl: string;
  addresses: {
    governor: `0x${string}`;
    vibToken: `0x${string}`;
    payroll: `0x${string}`;
  };
  abi: {
    governor: any;
    vibToken: any;
    payroll: any;
  };
};

const MIN_PROPOSAL_VIB = 1n * 10n ** 18n;

export function VibdaoCreateProposalButton() {
  const router = useRouter();
  const { address, chainId, isConnected } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const vibdaoWalletStats = useVibdaoWalletStatsContext();
  const [isChecking, setIsChecking] = useState(false);

  const handleCreate = async () => {
    if (!address) {
      toast("Connect your wallet to create a proposal.");
      return;
    }

    setIsChecking(true);
    try {
      const response = await fetch("/api/vibdao/contracts", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Failed to load VibDAO contract configuration.");
      }

      const contracts = (await response.json()) as ContractsPayload;

      if (chainId !== contracts.chainId) {
        await switchChainAsync({ chainId: contracts.chainId });
        toast("Network switched. Click again to continue.");
        return;
      }

      const client = createPublicClient({
        transport: http(contracts.rpcUrl),
      });

      const [votes, isFellow] = await Promise.all([
        Promise.resolve(
          vibdaoWalletStats.address?.toLowerCase() === address.toLowerCase()
            ? vibdaoWalletStats.votingPower
            : (client.readContract({
                address: contracts.addresses.vibToken,
                abi: contracts.abi.vibToken,
                functionName: "getVotes",
                args: [address as `0x${string}`],
              }) as Promise<bigint>)
        ),
        client.readContract({
          address: contracts.addresses.payroll,
          abi: contracts.abi.payroll,
          functionName: "isFellow",
          args: [address as `0x${string}`],
        }) as Promise<boolean>,
      ]);

      if (!isFellow && votes < MIN_PROPOSAL_VIB) {
        toast(
          `You need at least ${formatEther(MIN_PROPOSAL_VIB)} VIB voting power, or an active fellow role, to create a proposal.`
        );
        return;
      }

      router.push("/proposals/create-proposal");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to prepare proposal creation."
      );
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <ConnectKitButton.Custom>
      {({ show }) => (
        <UpdatedButton
          type={isConnected ? "primary" : "secondary"}
          variant="rounded"
          className="h-10 px-3 text-sm"
          isLoading={isChecking}
          onClick={() => {
            if (!isConnected) {
              toast("Connect your wallet to create a proposal.");
              show?.();
              return;
            }
            void handleCreate();
          }}
        >
          Create Proposal
        </UpdatedButton>
      )}
    </ConnectKitButton.Custom>
  );
}
