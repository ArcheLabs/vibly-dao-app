"use client";

import { encodeFunctionData, isAddress, parseEther } from "viem";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { UpdatedButton } from "@/components/Button";
import Markdown from "@/components/shared/Markdown/Markdown";
import FormCard from "@/app/proposals/draft/components/form/FormCard";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import { ZERO_ADDRESS } from "@/lib/constants";
import { formatTokenAmount } from "@/lib/vibdao/format";
import { useOnchainAction } from "./useOnchainAction";
import { getPublicClient } from "./useWallet";

type ProposalType =
  | "GrantProposal"
  | "AddFellowProposal"
  | "RemoveFellowProposal"
  | "PromoteFellowProposal"
  | "DemoteFellowProposal"
  | "SetRankSalaryProposal";
type ExtendedProposalType = ProposalType | "UpdateMinimumDonationProposal";

type ProposalCreateFormProps = {
  contracts: ClientContracts;
};

export function ProposalCreateForm({ contracts }: ProposalCreateFormProps) {
  const router = useRouter();
  const { isPending, run } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const [proposalType, setProposalType] =
    useState<ExtendedProposalType>("GrantProposal");
  const [title, setTitle] = useState("VibDAO governance proposal");
  const [selectedMode, setSelectedMode] = useState<"write" | "preview">(
    "write"
  );
  const [member, setMember] = useState(
    "0x90F79bf6EB2c4f870365E785982E1f101E93b906"
  );
  const [recipient, setRecipient] = useState(
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
  );
  const [amount, setAmount] = useState("25");
  const [rank, setRank] = useState("1");
  const [salary, setSalary] = useState("120");
  const [minimumDonation, setMinimumDonation] = useState("1");
  const [description, setDescription] = useState("");
  const [treasuryBalance, setTreasuryBalance] = useState<bigint | null>(null);
  const treasurySymbol = contracts.donationAsset.symbol;
  const showRecipient = proposalType === "GrantProposal";
  const showMember =
    proposalType === "AddFellowProposal" ||
    proposalType === "RemoveFellowProposal" ||
    proposalType === "PromoteFellowProposal" ||
    proposalType === "DemoteFellowProposal";
  const showRank =
    proposalType === "AddFellowProposal" ||
    proposalType === "SetRankSalaryProposal";
  const showSalary = proposalType === "SetRankSalaryProposal";
  const showGrantAmount = proposalType === "GrantProposal";
  const showMinimumDonation = proposalType === "UpdateMinimumDonationProposal";

  useEffect(() => {
    const publicClient = getPublicClient(contracts.chainId, contracts.rpcUrl);
    const isNative = contracts.donationAsset.type === "native";
    const dotAddress = contracts.addresses.dot;

    if (isNative) {
      void publicClient
        .getBalance({ address: contracts.addresses.treasury })
        .then((bal) => setTreasuryBalance(bal))
        .catch(() => setTreasuryBalance(null));
    } else if (dotAddress) {
      void publicClient
        .readContract({
          address: dotAddress,
          abi: contracts.abi.dot,
          functionName: "balanceOf",
          args: [contracts.addresses.treasury],
        })
        .then((bal) => setTreasuryBalance(bal as bigint))
        .catch(() => setTreasuryBalance(null));
    }
  }, [contracts]);

  const validationMessage = useMemo(() => {
    if (!title.trim()) return "Title is required.";
    if (showRecipient && !recipient.trim())
      return "Grant recipient is required.";
    if (
      showRecipient &&
      (!isAddress(recipient as `0x${string}`) ||
        recipient.toLowerCase() === ZERO_ADDRESS.toLowerCase())
    ) {
      return "Grant recipient must be a valid wallet address.";
    }
    if (showMember && !member.trim())
      return "Fellow member address is required.";
    if (
      showMember &&
      (!isAddress(member as `0x${string}`) ||
        member.toLowerCase() === ZERO_ADDRESS.toLowerCase())
    ) {
      return "Fellow member must be a valid wallet address.";
    }
    if (showGrantAmount) {
      try {
        const parsed = parseEther(amount);
        if (parsed <= 0n) {
          return `Grant amount must be greater than 0 ${treasurySymbol}.`;
        }
        if (treasuryBalance !== null && parsed > treasuryBalance) {
          return `Grant amount exceeds treasury balance (${formatTokenAmount(treasuryBalance.toString())} ${treasurySymbol}).`;
        }
      } catch {
        return `Grant amount must be greater than 0 ${treasurySymbol}.`;
      }
    }
    if (showRank) {
      const parsedRank = Number(rank);
      if (!Number.isInteger(parsedRank) || parsedRank < 1 || parsedRank > 4) {
        return "Rank must be an integer between 1 and 4.";
      }
    }
    if (showSalary) {
      try {
        if (parseEther(salary) <= 0n) {
          return `Salary must be greater than 0 ${treasurySymbol}.`;
        }
      } catch {
        return `Salary must be greater than 0 ${treasurySymbol}.`;
      }
    }
    if (showMinimumDonation) {
      try {
        if (parseEther(minimumDonation) < 1n * 10n ** 18n) {
          return `Minimum donation must be at least 1 ${treasurySymbol}.`;
        }
      } catch {
        return `Minimum donation must be at least 1 ${treasurySymbol}.`;
      }
    }
    return null;
  }, [
    amount,
    member,
    minimumDonation,
    rank,
    recipient,
    salary,
    showGrantAmount,
    showMember,
    showMinimumDonation,
    showRank,
    showRecipient,
    showSalary,
    title,
    treasuryBalance,
    treasurySymbol,
  ]);

  const submit = () => {
    void run({
      onWrite: async ({ account, walletClient }) => {
        if (validationMessage) {
          throw new Error(validationMessage);
        }
        let target = contracts.addresses.treasury;
        let calldata: `0x${string}`;

        if (proposalType === "GrantProposal") {
          calldata = encodeFunctionData({
            abi: contracts.abi.treasury,
            functionName: "grantToken",
            args: [recipient as `0x${string}`, parseEther(amount)],
          });
        } else if (proposalType === "AddFellowProposal") {
          target = contracts.addresses.payroll;
          calldata = encodeFunctionData({
            abi: contracts.abi.payroll,
            functionName: "addFellow",
            args: [member as `0x${string}`, Number(rank)],
          });
        } else if (proposalType === "RemoveFellowProposal") {
          target = contracts.addresses.payroll;
          calldata = encodeFunctionData({
            abi: contracts.abi.payroll,
            functionName: "removeFellow",
            args: [member as `0x${string}`],
          });
        } else if (proposalType === "PromoteFellowProposal") {
          target = contracts.addresses.payroll;
          calldata = encodeFunctionData({
            abi: contracts.abi.payroll,
            functionName: "promoteFellow",
            args: [member as `0x${string}`],
          });
        } else if (proposalType === "DemoteFellowProposal") {
          target = contracts.addresses.payroll;
          calldata = encodeFunctionData({
            abi: contracts.abi.payroll,
            functionName: "demoteFellow",
            args: [member as `0x${string}`],
          });
        } else if (proposalType === "SetRankSalaryProposal") {
          target = contracts.addresses.payroll;
          calldata = encodeFunctionData({
            abi: contracts.abi.payroll,
            functionName: "setRankSalary",
            args: [Number(rank), parseEther(salary)],
          });
        } else {
          target = contracts.addresses.donationController;
          calldata = encodeFunctionData({
            abi: contracts.abi.donationController,
            functionName: "setMinimumDonation",
            args: [parseEther(minimumDonation)],
          });
        }

        const proposalDescription = description.trim()
          ? `# ${title.trim()}\n\n${description.trim()}`
          : `# ${title.trim()}`;

        return walletClient.writeContract({
          account,
          address: contracts.addresses.governor,
          abi: contracts.abi.governor,
          functionName: "propose",
          args: [[target], [0n], [calldata], proposalDescription],
        });
      },
      onSuccess: async () => {
        toast.success("Proposal submitted successfully.");
        toast(
          "The proposal will appear after the chain confirms it and the indexer syncs the new block."
        );
        router.push("/proposals");
        router.refresh();
      },
    });
  };

  return (
    <FormCard>
      <FormCard.Header>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em]">
            Onchain Proposal
          </p>
          <h3 className="text-xl font-semibold text-primary">
            Create Proposal
          </h3>
          <p className="text-sm leading-6 text-secondary">
            Submit a governance action directly to the VibDAO governor using the
            connected wallet on the active network.
          </p>
        </div>
      </FormCard.Header>

      <FormCard.Section>
        <div className="grid gap-6 md:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              Proposal Type
            </span>
            <select
              value={proposalType}
              onChange={(event) =>
                setProposalType(event.target.value as ExtendedProposalType)
              }
              className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
            >
              <option value="GrantProposal">Grant Proposal</option>
              <option value="AddFellowProposal">Add Fellow Proposal</option>
              <option value="RemoveFellowProposal">
                Remove Fellow Proposal
              </option>
              <option value="PromoteFellowProposal">
                Promote Fellow Proposal
              </option>
              <option value="DemoteFellowProposal">
                Demote Fellow Proposal
              </option>
              <option value="SetRankSalaryProposal">
                Set Rank Salary Proposal
              </option>
              <option value="UpdateMinimumDonationProposal">
                Update Minimum Donation Proposal
              </option>
            </select>
          </label>

          <label className="flex flex-col gap-2 md:col-span-1">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              Title
            </span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              placeholder="Summarize the proposal"
            />
          </label>

          <label className="flex flex-col gap-2 md:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              Body
            </span>
            <div className="flex flex-col">
              <div className="min-h-[220px] w-full rounded-t-lg border border-line bg-wash text-primary">
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={`min-h-[220px] w-full resize-y rounded-t-lg border-0 bg-wash p-4 text-primary placeholder:text-tertiary focus:outline-none focus:ring-0 ${
                    selectedMode === "write" ? "block" : "hidden"
                  }`}
                  placeholder="Write the full proposal body in markdown."
                />
                <div
                  className={`rounded-t-lg bg-transparent px-4 ${
                    selectedMode === "preview" ? "block" : "hidden"
                  }`}
                >
                  <Markdown
                    content={description.trim() || "_Nothing to preview yet._"}
                    wrapperClassName="min-h-[220px]"
                    className="min-h-[220px]"
                  />
                </div>
              </div>
              <div className="flex w-full flex-row justify-end gap-x-1 rounded-b-lg border-x border-b border-line py-3 pr-2">
                <button
                  type="button"
                  className={`rounded-full px-3 py-2 font-medium ${
                    selectedMode === "write"
                      ? "bg-tertiary/5 text-primary"
                      : "text-tertiary"
                  }`}
                  onClick={() => setSelectedMode("write")}
                >
                  Write
                </button>
                <button
                  type="button"
                  className={`rounded-full px-3 py-2 font-medium ${
                    selectedMode === "preview"
                      ? "bg-tertiary/5 text-primary"
                      : "text-tertiary"
                  }`}
                  onClick={() => setSelectedMode("preview")}
                >
                  Preview
                </button>
              </div>
            </div>
          </label>

          {showMember ? (
            <label className="flex flex-col gap-2 md:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Fellow Member Address
              </span>
              <input
                value={member}
                onChange={(event) => setMember(event.target.value)}
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              />
            </label>
          ) : null}

          {showRecipient ? (
            <label className="flex flex-col gap-2 md:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Grant Recipient
              </span>
              <input
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              />
            </label>
          ) : null}

          {showGrantAmount ? (
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Grant Amount ({treasurySymbol})
              </span>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                type="number"
                min="0"
                step="0.01"
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              />
              {treasuryBalance !== null && (
                <span className="text-xs text-secondary">
                  Treasury balance:{" "}
                  {formatTokenAmount(treasuryBalance.toString())}{" "}
                  {treasurySymbol}
                </span>
              )}
            </label>
          ) : null}

          {showRank ? (
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Rank (I–IV)
              </span>
              <select
                value={rank}
                onChange={(event) => setRank(event.target.value)}
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              >
                <option value="1">I — 500 DOT/month</option>
                <option value="2">II — 1,000 DOT/month</option>
                <option value="3">III — 5,000 DOT/month</option>
                <option value="4">IV — 7,000 DOT/month</option>
              </select>
            </label>
          ) : null}

          {showSalary ? (
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Monthly Salary ({treasurySymbol})
              </span>
              <input
                value={salary}
                onChange={(event) => setSalary(event.target.value)}
                type="number"
                min="0"
                step="0.01"
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              />
            </label>
          ) : null}

          {showMinimumDonation ? (
            <label className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                Minimum Donation ({treasurySymbol})
              </span>
              <input
                value={minimumDonation}
                onChange={(event) => setMinimumDonation(event.target.value)}
                type="number"
                min="1"
                step="0.01"
                className="border bg-wash border-line placeholder:text-tertiary text-primary p-3 rounded-lg w-full"
              />
            </label>
          ) : null}
        </div>
      </FormCard.Section>

      <FormCard.Footer>
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-line bg-neutral px-4 py-4">
            <p className="text-sm leading-6 text-secondary">
              The proposal will be created onchain immediately. Make sure the
              connected wallet has enough VIB voting power and is connected to
              the active network before submitting.
            </p>
          </div>
          {validationMessage ? (
            <p className="text-sm text-red-600">{validationMessage}</p>
          ) : null}
          <div className="flex justify-end">
            <UpdatedButton
              type={validationMessage ? "disabled" : "primary"}
              variant="rounded"
              className="h-12 min-w-[220px]"
              isLoading={isPending}
              disabled={Boolean(validationMessage) || isPending}
              onClick={submit}
            >
              Submit Proposal
            </UpdatedButton>
          </div>
        </div>
      </FormCard.Footer>
    </FormCard>
  );
}
