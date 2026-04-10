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

  const query = useQuery<{
    votingPower: VotingPowerData | null;
    chains: string[][] | null;
    delegate: Delegate | null;
    votes: Vote[] | null;
  }>({
    enabled: !!address && !!finalBlockNumber,
    queryKey: ["useFetchAllForVoting", address, proposal, finalBlockNumber],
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
    isVibdaoLocalRuntimeEnabled() && vibdaoWalletStats.address
      ? {
          ...query.data,
          votingPower: {
            directVP: vibdaoWalletStats.balance.toString(),
            advancedVP: "0",
            totalVP: vibdaoWalletStats.votingPower.toString(),
          },
        }
      : query.data;

  return { data, isSuccess: query.isSuccess, isPending: query.isPending };
};

export default useFetchAllForVoting;
