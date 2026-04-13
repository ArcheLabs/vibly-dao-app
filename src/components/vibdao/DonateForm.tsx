"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAccount } from "wagmi";
import toast from "react-hot-toast";
import { ConnectKitButton } from "connectkit";
import { UpdatedButton } from "@/components/Button";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import { formatTokenAmount } from "@/lib/vibdao/format";
import { formatEther, parseEther } from "viem";
import { useOnchainAction } from "./useOnchainAction";
import { getPublicClient } from "./useWallet";

type DonateFormProps = {
  contracts: ClientContracts;
  minimumDonation: string;
};

export function DonateForm({ contracts, minimumDonation }: DonateFormProps) {
  const router = useRouter();
  const { address, chainId, isConnected } = useAccount();
  const { isPending, run } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const [amount, setAmount] = useState("1");
  const deferredAmount = useDeferredValue(amount);
  const minimumDonationLabel = formatTokenAmount(minimumDonation);
  const minimumDonationInput = formatEther(BigInt(minimumDonation));
  const isWrongChain = isConnected && chainId !== contracts.chainId;
  const donationSymbol = contracts.donationAsset.symbol;
  const isNativeDonation = contracts.donationAsset.type === "native";
  const [treasuryBalance, setTreasuryBalance] = useState<bigint | null>(null);

  useEffect(() => {
    const publicClient = getPublicClient(contracts.chainId, contracts.rpcUrl);
    const dotAddress = contracts.addresses.dot;

    if (isNativeDonation) {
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
  }, [contracts, isNativeDonation]);

  const parsedAmount = useMemo(() => {
    try {
      return parseEther(deferredAmount || "0");
    } catch {
      return null;
    }
  }, [deferredAmount]);
  const isAmountInvalid =
    parsedAmount === null ||
    parsedAmount <= 0n ||
    parsedAmount < BigInt(minimumDonation);

  const donate = () => {
    void run({
      onWrite: async ({ account, walletClient }) => {
        if (!address) throw new Error("Connect wallet first");
        if (parsedAmount === null || parsedAmount <= 0n) {
          throw new Error("Enter a valid amount");
        }
        if (parsedAmount < BigInt(minimumDonation)) {
          throw new Error(
            `Minimum donation is ${minimumDonationLabel} ${donationSymbol}`
          );
        }

        if (isNativeDonation) {
          return walletClient.writeContract({
            account,
            address: contracts.addresses.donationController,
            abi: contracts.abi.donationController,
            functionName: "donate",
            args: [parsedAmount],
            value: parsedAmount,
          });
        }

        if (!contracts.addresses.dot) {
          throw new Error("Donation asset is not configured.");
        }
        const approvalHash = await walletClient.writeContract({
          account,
          address: contracts.addresses.dot,
          abi: contracts.abi.dot,
          functionName: "approve",
          args: [contracts.addresses.donationController, parsedAmount],
        });
        await getPublicClient(
          contracts.chainId,
          contracts.rpcUrl
        ).waitForTransactionReceipt({
          hash: approvalHash,
        });

        return walletClient.writeContract({
          account,
          address: contracts.addresses.donationController,
          abi: contracts.abi.donationController,
          functionName: "donate",
          args: [parsedAmount],
        });
      },
      onSuccess: async () => {
        toast.success(`${donationSymbol} donation submitted successfully.`);
        toast(
          "Treasury totals and voting power update after the indexer catches up. You can create proposals once you meet the threshold."
        );
        if (parsedAmount !== null && parsedAmount > 0n) {
          setTreasuryBalance((prev) =>
            prev !== null ? prev + parsedAmount : parsedAmount
          );
        }
        router.refresh();
        window.setTimeout(() => {
          router.refresh();
        }, 2000);
      },
    });
  };

  const preview =
    parsedAmount === null || parsedAmount <= 0n
      ? "0"
      : formatTokenAmount(parsedAmount.toString());
  const amountHint =
    parsedAmount !== null &&
    parsedAmount > 0n &&
    parsedAmount >= BigInt(minimumDonation)
      ? null
      : `Minimum donation is ${minimumDonationLabel} ${donationSymbol}.`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-semibold text-primary">
          Donate {donationSymbol}
        </h3>
      </div>
      {treasuryBalance !== null && (
        <p className="text-sm text-secondary">
          Treasury balance:{" "}
          <span className="font-semibold text-primary">
            {formatTokenAmount(treasuryBalance.toString())} {donationSymbol}
          </span>
        </p>
      )}
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-secondary">
          Every {donationSymbol} donated to the treasury mints the same amount
          of non-transferable, non-delegable VIB voting power. Your VIB is bound
          to your address and cannot be transferred or delegated to others.
        </p>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-secondary">
            {donationSymbol} amount
          </span>
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            type="number"
            min={minimumDonationInput}
            step="0.01"
            className={`h-14 rounded-lg border bg-white px-4 text-lg text-primary outline-none transition-colors ${
              isAmountInvalid
                ? "border-red-400 focus:border-red-500"
                : "border-line focus:border-primary"
            }`}
          />
        </label>
        {amountHint ? (
          <p className="text-sm text-red-600">{amountHint}</p>
        ) : null}
        <p className="text-sm text-secondary">
          Expected VIB:{" "}
          <span className="font-semibold text-primary">{preview}</span>
        </p>
        <ConnectKitButton.Custom>
          {({ show }) => (
            <UpdatedButton
              type={
                isConnected && !isWrongChain && isAmountInvalid
                  ? "disabled"
                  : "primary"
              }
              variant="rounded"
              className="h-12 text-sm"
              fullWidth
              isLoading={isPending}
              disabled={
                isPending || (isConnected && !isWrongChain && isAmountInvalid)
              }
              onClick={() => {
                if (!isConnected) {
                  toast("Connect your wallet to continue.");
                  show?.();
                  return;
                }
                donate();
              }}
            >
              {isPending
                ? "Submitting..."
                : !isConnected
                  ? "Connect Wallet"
                  : isWrongChain
                    ? "Switch Network"
                    : isNativeDonation
                      ? `Donate ${donationSymbol}`
                      : `Approve + Donate ${donationSymbol}`}
            </UpdatedButton>
          )}
        </ConnectKitButton.Custom>
      </div>
    </div>
  );
}
