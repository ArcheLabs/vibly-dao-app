"use client";

import { useState } from "react";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import type { FriendlyError } from "@/lib/vibdao/errors";
import type { ProposalRecord } from "@/lib/vibdao/types";
import { useOnchainAction } from "./useOnchainAction";

type ProposalActionBarProps = {
  proposal: ProposalRecord;
  contracts: ClientContracts;
};

export function ProposalActionBar({
  proposal,
  contracts,
}: ProposalActionBarProps) {
  const { wallet, run: runOnchain } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const [message, setMessage] = useState<FriendlyError | null>(null);

  const runAction = (
    label: string,
    writer: (
      account: `0x${string}`,
      walletClient: NonNullable<typeof wallet.walletClient>
    ) => Promise<void>
  ) => {
    void runOnchain({
      onWrite: async ({ account, walletClient }) => {
        await writer(account, walletClient);
      },
      onSuccess: async () => {
        setMessage({ text: `${label} submitted`, level: "info" });
      },
      switchedMessage: "Network switched. Click the action again to continue.",
    });
  };

  return (
    <div className="panel">
      <div className="panelHeader">
        <h3>Governance Actions</h3>
      </div>
      <div className="buttonRow">
        <button
          className="button secondary"
          onClick={() =>
            runAction("Vote For", async (account, walletClient) => {
              await walletClient.writeContract({
                account,
                address: contracts.addresses.governor,
                abi: contracts.abi.governor,
                functionName: "castVote",
                args: [BigInt(proposal.proposalId), 1],
              });
            })
          }
        >
          Vote For
        </button>
        <button
          className="button secondary"
          onClick={() =>
            runAction("Vote Against", async (account, walletClient) => {
              await walletClient.writeContract({
                account,
                address: contracts.addresses.governor,
                abi: contracts.abi.governor,
                functionName: "castVote",
                args: [BigInt(proposal.proposalId), 0],
              });
            })
          }
        >
          Vote Against
        </button>
        <button
          className="button secondary"
          onClick={() =>
            runAction("Queue", async (account, walletClient) => {
              await walletClient.writeContract({
                account,
                address: contracts.addresses.governor,
                abi: contracts.abi.governor,
                functionName: "queue",
                args: [BigInt(proposal.proposalId)],
              });
            })
          }
        >
          Queue
        </button>
        <button
          className="button"
          onClick={() =>
            runAction("Execute", async (account, walletClient) => {
              await walletClient.writeContract({
                account,
                address: contracts.addresses.governor,
                abi: contracts.abi.governor,
                functionName: "execute",
                args: [BigInt(proposal.proposalId)],
              });
            })
          }
        >
          Execute
        </button>
      </div>
      {message ? (
        <p
          className={`muted ${
            message.level === "warning"
              ? "warning"
              : message.level === "error"
                ? "warning"
                : ""
          }`}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
