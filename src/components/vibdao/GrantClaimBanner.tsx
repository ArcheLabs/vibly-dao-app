"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";

import type { ClientContracts } from "@/lib/vibdao/contracts";
import type { FriendlyError } from "@/lib/vibdao/errors";
import type { ProposalRecord } from "@/lib/vibdao/types";
import { formatTokenAmount, shortenAddress } from "@/lib/vibdao/format";
import { useOnchainAction } from "./useOnchainAction";
import { getPublicClient } from "./useWallet";

const ProposalState = {
  Succeeded: 3,
  Queued: 4,
  Executed: 5,
} as const;

type Props = {
  proposal: ProposalRecord;
  contracts: ClientContracts;
};

export function GrantClaimBanner({ proposal, contracts }: Props) {
  const { wallet, isPending, run } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const { address } = useAccount();
  const [onChainState, setOnChainState] = useState<number | null>(null);
  const [message, setMessage] = useState<FriendlyError | null>(null);

  const grantAction = proposal.actions.find((a) => a.actionType === "grant");
  const hasGrant = grantAction !== undefined;

  const pc = getPublicClient(contracts.chainId, contracts.rpcUrl);
  const govAddr = contracts.addresses.governor;
  const govAbi = contracts.abi.governor;
  const pid = BigInt(proposal.proposalId);

  useEffect(() => {
    if (!hasGrant) return;

    pc.readContract({
      address: govAddr,
      abi: govAbi,
      functionName: "state",
      args: [pid],
    }).then((s) => setOnChainState(Number(s)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasGrant]);

  if (!grantAction) return null;
  if (proposal.proposalType !== "GrantProposal") return null;

  const isSucceeded = onChainState === ProposalState.Succeeded;
  const isQueued = onChainState === ProposalState.Queued;
  const isExecuted = onChainState === ProposalState.Executed;

  if (!isSucceeded && !isQueued && !isExecuted) return null;

  const isRecipient =
    !!address &&
    !!grantAction.recipient &&
    address.toLowerCase() === grantAction.recipient.toLowerCase();

  const handleAction = () => {
    setMessage(null);
    void run({
      onWrite: async ({ account, walletClient }) => {
        if (isSucceeded) {
          return walletClient.writeContract({
            account,
            address: govAddr,
            abi: govAbi,
            functionName: "queue",
            args: [pid],
          });
        }
        return walletClient.writeContract({
          account,
          address: govAddr,
          abi: govAbi,
          functionName: "execute",
          args: [pid],
        });
      },
      onSuccess: async () => {
        const newState = await pc.readContract({
          address: govAddr,
          abi: govAbi,
          functionName: "state",
          args: [pid],
        });
        setOnChainState(Number(newState));
        setMessage({
          text: isSucceeded
            ? "Proposal queued. You can now execute the grant."
            : "Grant executed! Tokens have been transferred.",
          level: "info",
        });
      },
      onError: (friendly) => {
        setMessage(friendly);
      },
    });
  };

  const buttonLabel = isPending
    ? "Submitting…"
    : isSucceeded
      ? "Queue Grant"
      : "Claim Grant";

  return (
    <div
      className="panel"
      style={{
        background: isExecuted
          ? "rgba(22, 163, 74, 0.08)"
          : "rgba(202, 138, 4, 0.08)",
        border: isExecuted
          ? "1px solid rgba(22, 163, 74, 0.3)"
          : "1px solid rgba(202, 138, 4, 0.3)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div className="stackXs">
          <h3 style={{ margin: 0 }}>
            {isExecuted ? "Grant Claimed" : "Grant Available"}
          </h3>
          <p className="muted" style={{ margin: 0 }}>
            {formatTokenAmount(grantAction.amount)} DOT →{" "}
            {shortenAddress(grantAction.recipient ?? "")}
          </p>
        </div>
        {!isExecuted && isRecipient && (
          <button
            className="button"
            disabled={isPending || !address}
            onClick={handleAction}
          >
            {buttonLabel}
          </button>
        )}
        {isExecuted && (
          <span style={{ color: "#16a34a", fontWeight: 600 }}>
            ✓ Transferred
          </span>
        )}
      </div>
      {message && (
        <p
          className={`muted ${message.level === "warning" || message.level === "error" ? "warning" : ""}`}
          style={{ marginTop: "0.5rem" }}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
