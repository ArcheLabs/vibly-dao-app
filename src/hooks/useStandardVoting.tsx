import { MissingVote } from "@/lib/voteUtils";
import { useCallback, useState } from "react";
import { useWriteContract } from "wagmi";
import Tenant from "@/lib/tenant/tenant";
import { trackEvent } from "@/lib/analytics";
import { useAccount } from "wagmi";
import { ANALYTICS_EVENT_NAMES } from "@/lib/types.d";
import { wrappedWaitForTransactionReceipt } from "@/lib/utils";
import { WriteContractErrorType } from "wagmi/actions";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

const useStandardVoting = ({
  proposalId,
  support,
  reason = "",
  params,
  missingVote,
}: {
  proposalId: string;
  support: number;
  reason?: string;
  params?: `0x${string}`;
  missingVote: MissingVote;
}) => {
  const { contracts } = Tenant.current();
  const { address } = useAccount();
  const {
    writeContractAsync: standardVote,
    isError: _standardVoteError,
    error: _error,
  } = useWriteContract();

  const [standardVoteError, setStandardVoteError] =
    useState(_standardVoteError);
  const [standardVoteErrorDetails, setStandardVoteErrorDetails] =
    useState<WriteContractErrorType | null>(_error);
  const [standardVoteLoading, setStandardVoteLoading] = useState(false);
  const [standardVoteSuccess, setStandardVoteSuccess] = useState(false);
  const [standardTxHash, setStandardTxHash] = useState<string | undefined>(
    undefined
  );
  const [advancedTxHash] = useState<string | undefined>(undefined);

  const write = useCallback(() => {
    const _standardVote = async () => {
      setStandardVoteLoading(true);
      try {
        let governorAddress = contracts.governor.address as `0x${string}`;
        let governorAbi = contracts.governor.abi;
        let governorChainId = contracts.governor.chain.id;

        if (isVibdaoLocalRuntimeEnabled()) {
          const response = await fetch("/api/vibdao/contracts");
          if (!response.ok) {
            throw new Error("Unable to load VibDAO contract configuration.");
          }

          const vibdaoContracts = await response.json();
          governorAddress = vibdaoContracts.addresses.governor;
          governorAbi = vibdaoContracts.abi.governor;
          governorChainId = vibdaoContracts.chainId;
        }

        const directTx = await standardVote({
          address: governorAddress,
          abi: governorAbi,
          functionName: !!reason ? "castVoteWithReason" : "castVote",
          args: !!reason
            ? [BigInt(proposalId), support, reason]
            : [BigInt(proposalId), support],
          chainId: governorChainId,
        });

        const { status, transactionHash } =
          await wrappedWaitForTransactionReceipt({
            hash: directTx,
            address: address as `0x${string}`,
          });

        if (status === "success") {
          setStandardTxHash(transactionHash);

          await trackEvent({
            event_name: ANALYTICS_EVENT_NAMES.STANDARD_VOTE,
            event_data: {
              proposal_id: proposalId,
              support: support,
              reason: reason,
              params: params,
              voter: address as `0x${string}`,
              transaction_hash: transactionHash,
            },
          });
          setStandardVoteSuccess(true);
        }
      } catch (error) {
        setStandardVoteError(true);
        setStandardVoteErrorDetails(error as WriteContractErrorType);
      } finally {
        setStandardVoteLoading(false);
      }
    };

    const vote = async () => {
      switch (missingVote) {
        case "DIRECT":
          await _standardVote();
          break;
      }
    };

    vote();
  }, [
    address,
    contracts.governor.abi,
    contracts.governor.address,
    contracts.governor.chain.id,
    missingVote,
    params,
    proposalId,
    reason,
    standardVote,
    support,
  ]);

  return {
    isLoading: standardVoteLoading,
    isError: standardVoteError || _standardVoteError,
    resetError: () => {
      setStandardVoteError(false);
      setStandardVoteErrorDetails(null);
    },
    isSuccess: standardVoteSuccess,
    write,
    error: standardVoteErrorDetails,
    data: { advancedTxHash, standardTxHash },
  };
};

export default useStandardVoting;
