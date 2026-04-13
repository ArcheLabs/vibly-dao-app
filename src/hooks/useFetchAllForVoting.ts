"use client";

import { useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { type Proposal } from "@/app/api/common/proposals/proposal";
import { VotingPowerData } from "@/app/api/common/voting-power/votingPower";
import { Delegate } from "@/app/api/common/delegates/delegate";
import { Vote } from "@/app/api/common/votes/vote";
import { useVibdaoWalletStatsContext } from "@/contexts/VibdaoWalletStatsContext";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

const useFetchAllForVoting = ({
  proposal,
  blockNumber,
}: {
  proposal: Proposal;
  blockNumber?: number;
}) => {
  const { address } = useAccount();
  const vibdaoWalletStats = useVibdaoWalletStatsContext();
  const finalBlockNumber = blockNumber ?? proposal.snapshotBlockNumber;
  const isLocalRuntime = isVibdaoLocalRuntimeEnabled();

  const query = useQuery<{
    votingPower: VotingPowerData | null;
    chains: string[][] | null;
    delegate: Delegate | null;
    votes: Vote[] | null;
  }>({
    enabled: !!address && !!finalBlockNumber,
    queryKey: ["useFetchAllForVoting", address, proposal.id, finalBlockNumber],
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetch(
        `/api/common/votes?address=${address}&blockNumber=${finalBlockNumber}&proposalId=${proposal.id}`
      );

      const {
        votingPower,
        authorityChains,
        delegate,
        votesForProposalAndDelegate,
      } = await res.json();

      return {
        chains: authorityChains,
        delegate,
        votes: votesForProposalAndDelegate,
        votingPower,
      };
    },
  });

  const data =
    isLocalRuntime && vibdaoWalletStats.address
      ? {
        ...query.data,
        chains: query.data?.chains ?? [
          [vibdaoWalletStats.address.toLowerCase()],
        ],
        votingPower: {
          directVP: vibdaoWalletStats.balance.toString(),
          advancedVP: "0",
          totalVP: vibdaoWalletStats.votingPower.toString(),
        },
      }
      : query.data;

  const isPending = isLocalRuntime
    ? (Boolean(address) && vibdaoWalletStats.isPending) || query.isPending
    : query.isPending;

  const isSuccess = isLocalRuntime
    ? Boolean(
      data?.votingPower || data?.votes || data?.delegate || data?.chains
    )
    : query.isSuccess;

  return { data, isSuccess, isPending };
};

export default useFetchAllForVoting;
