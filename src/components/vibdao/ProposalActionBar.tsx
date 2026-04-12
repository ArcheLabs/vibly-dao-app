"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import type { FriendlyError } from "@/lib/vibdao/errors";
import { friendlyContractError } from "@/lib/vibdao/errors";
import type { ProposalRecord } from "@/lib/vibdao/types";
import { useOnchainAction } from "./useOnchainAction";
import { getPublicClient } from "./useWallet";

/** Proposal states from VibGovernor — matches on-chain enum */
const ProposalState = {
  Pending: 0,
  Active: 1,
  Defeated: 2,
  Succeeded: 3,
  Queued: 4,
  Executed: 5,
} as const;

const stateLabel: Record<number, string> = {
  0: "Pending",
  1: "Active",
  2: "Defeated",
  3: "Succeeded",
  4: "Queued",
  5: "Executed",
};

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
  const { address } = useAccount();
  const [message, setMessage] = useState<FriendlyError | null>(null);

  const pc = getPublicClient(contracts.chainId, contracts.rpcUrl);
  const govAddr = contracts.addresses.governor;
  const govAbi = contracts.abi.governor;
  const pid = BigInt(proposal.proposalId);

  /** Read on-chain proposal state */
  async function readState(): Promise<number> {
    return Number(
      await pc.readContract({
        address: govAddr,
        abi: govAbi,
        functionName: "state",
        args: [pid],
      })
    );
  }

  /** Pre-flight: check proposal state + voter eligibility */
  async function preflightVote(account: `0x${string}`): Promise<string | null> {
    const [onChainState, alreadyVoted] = await Promise.all([
      readState(),
      pc.readContract({
        address: govAddr,
        abi: govAbi,
        functionName: "hasVoted",
        args: [pid, account],
      }) as Promise<boolean>,
    ]);

    if (onChainState !== ProposalState.Active) {
      return `Cannot vote — proposal is ${stateLabel[onChainState] ?? `state ${onChainState}`}, not Active.`;
    }
    if (alreadyVoted) {
      return "You have already voted on this proposal.";
    }
    return null;
  }

  const runAction = (
    label: string,
    writer: (
      account: `0x${string}`,
      walletClient: NonNullable<typeof wallet.walletClient>
    ) => Promise<`0x${string}`>,
    preflight?: (account: `0x${string}`) => Promise<string | null>
  ) => {
    setMessage(null);
    void runOnchain({
      onWrite: async ({ account, walletClient }) => {
        if (preflight) {
          const err = await preflight(account);
          if (err) {
            setMessage({ text: err, level: "warning" });
            throw new Error(err);
          }
        }
        return writer(account, walletClient);
      },
      onSuccess: async () => {
        setMessage({ text: `${label} submitted`, level: "info" });
      },
      switchedMessage: "Network switched. Click the action again to continue.",
      onError: (friendly) => {
        setMessage(friendly);
      },
    });
  };

  return (
    <div className="panel">
      <div className="panelHeader">
        <h3>Governance Actions</h3>
      </div>
      {address ? null : (
        <p className="muted" style={{ marginBottom: "0.5rem" }}>
          Connect your wallet to interact with this proposal.
        </p>
      )}
      <div className="buttonRow">
        <button
          className="button secondary"
          onClick={() =>
            runAction(
              "Vote For",
              async (account, walletClient) =>
                walletClient.writeContract({
                  account,
                  address: govAddr,
                  abi: govAbi,
                  functionName: "castVote",
                  args: [pid, 1],
                }),
              preflightVote
            )
          }
        >
          Vote For
        </button>
        <button
          className="button secondary"
          onClick={() =>
            runAction(
              "Vote Against",
              async (account, walletClient) =>
                walletClient.writeContract({
                  account,
                  address: govAddr,
                  abi: govAbi,
                  functionName: "castVote",
                  args: [pid, 0],
                }),
              preflightVote
            )
          }
        >
          Vote Against
        </button>
        <button
          className="button secondary"
          onClick={() =>
            runAction(
              "Queue",
              async (account, walletClient) =>
                walletClient.writeContract({
                  account,
                  address: govAddr,
                  abi: govAbi,
                  functionName: "queue",
                  args: [pid],
                }),
              async () => {
                const s = await readState();
                if (s !== ProposalState.Succeeded) {
                  return `Cannot queue — proposal is ${stateLabel[s] ?? `state ${s}`}, not Succeeded.`;
                }
                return null;
              }
            )
          }
        >
          Queue
        </button>
        <button
          className="button"
          onClick={() =>
            runAction(
              "Execute",
              async (account, walletClient) =>
                walletClient.writeContract({
                  account,
                  address: govAddr,
                  abi: govAbi,
                  functionName: "execute",
                  args: [pid],
                }),
              async () => {
                const s = await readState();
                if (s !== ProposalState.Queued) {
                  return `Cannot execute — proposal is ${stateLabel[s] ?? `state ${s}`}, not Queued.`;
                }
                return null;
              }
            )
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
