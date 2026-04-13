"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { UpdatedButton } from "@/components/Button";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import type { ErrorLevel, FriendlyError } from "@/lib/vibdao/errors";
import { friendlyContractError } from "@/lib/vibdao/errors";
import { formatTokenAmount } from "@/lib/vibdao/format";
import { getPublicClient } from "./useWallet";
import { useOnchainAction } from "./useOnchainAction";

type ClaimCardProps = {
  contracts: ClientContracts;
};

export function ClaimCard({ contracts }: ClaimCardProps) {
  const router = useRouter();
  const { wallet, isPending, run } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const [claimable, setClaimable] = useState<string>("0");
  const [treasuryBalance, setTreasuryBalance] = useState<bigint | null>(null);
  const [isActiveFellow, setIsActiveFellow] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    level: ErrorLevel;
  } | null>(null);
  const salarySymbol = contracts.donationAsset.symbol;

  useEffect(() => {
    if (!wallet.account) return;

    const publicClient = getPublicClient(contracts.chainId, contracts.rpcUrl);
    const isNative = contracts.donationAsset.type === "native";
    const dotAddress = contracts.addresses.dot;

    const treasuryBalancePromise = isNative
      ? publicClient.getBalance({ address: contracts.addresses.treasury })
      : dotAddress
        ? (publicClient.readContract({
            address: dotAddress,
            abi: contracts.abi.dot,
            functionName: "balanceOf",
            args: [contracts.addresses.treasury],
          }) as Promise<bigint>)
        : Promise.resolve(null as bigint | null);

    void Promise.all([
      publicClient.readContract({
        address: contracts.addresses.payroll,
        abi: contracts.abi.payroll,
        functionName: "claimable",
        args: [wallet.account],
      }),
      publicClient.readContract({
        address: contracts.addresses.payroll,
        abi: contracts.abi.payroll,
        functionName: "fellows",
        args: [wallet.account],
      }),
      treasuryBalancePromise,
    ])
      .then(([claimableAmount, fellow, tBal]) => {
        setClaimable((claimableAmount as bigint).toString());
        setTreasuryBalance(tBal);
        const [active] = fellow as readonly [
          boolean,
          bigint,
          bigint,
          bigint,
          bigint,
        ];
        setIsActiveFellow(active);
        setMessage(null);
      })
      .catch((error) => {
        setMessage(friendlyContractError(error));
      });
  }, [contracts, wallet.account]);

  const claim = () => {
    void run({
      onWrite: async ({ account, walletClient }) => {
        return walletClient.writeContract({
          account,
          address: contracts.addresses.payroll,
          abi: contracts.abi.payroll,
          functionName: "claim",
          args: [],
        });
      },
      onSuccess: async () => {
        toast.success("Salary claim submitted successfully.");
        toast(
          `Your ${salarySymbol} claim will appear in the activity feed after the indexer syncs the latest block.`
        );
        const pc = getPublicClient(contracts.chainId, contracts.rpcUrl);
        const isNative = contracts.donationAsset.type === "native";
        const dotAddress = contracts.addresses.dot;

        const tBalPromise = isNative
          ? pc.getBalance({ address: contracts.addresses.treasury })
          : dotAddress
            ? (pc.readContract({
                address: dotAddress,
                abi: contracts.abi.dot,
                functionName: "balanceOf",
                args: [contracts.addresses.treasury],
              }) as Promise<bigint>)
            : Promise.resolve(null as bigint | null);

        const [claimableAmount, fellow, tBal] = await Promise.all([
          pc.readContract({
            address: contracts.addresses.payroll,
            abi: contracts.abi.payroll,
            functionName: "claimable",
            args: [wallet.account as `0x${string}`],
          }),
          pc.readContract({
            address: contracts.addresses.payroll,
            abi: contracts.abi.payroll,
            functionName: "fellows",
            args: [wallet.account as `0x${string}`],
          }),
          tBalPromise,
        ]);
        setClaimable((claimableAmount as bigint).toString());
        setTreasuryBalance(tBal);
        setIsActiveFellow(Boolean((fellow as readonly [boolean])[0]));
        router.refresh();
      },
    });
  };

  const displayClaimable = (() => {
    if (treasuryBalance === null) return claimable;
    const c = BigInt(claimable);
    return c > treasuryBalance ? treasuryBalance.toString() : claimable;
  })();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-semibold text-primary">Claim Salary</h3>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-wash px-4 py-3">
          <span className="text-sm text-secondary">Connected Fellow</span>
          <strong className="text-lg font-semibold text-primary">
            {isActiveFellow ? "Yes" : "No"}
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-wash px-4 py-3">
          <span className="text-sm text-secondary">
            Claimable {salarySymbol}
          </span>
          <strong className="text-lg font-semibold text-primary">
            {formatTokenAmount(displayClaimable)}
          </strong>
        </div>
        <UpdatedButton
          type={!wallet.account || !isActiveFellow ? "disabled" : "primary"}
          variant="rounded"
          fullWidth
          isLoading={isPending}
          className="h-12 text-sm"
          onClick={claim}
          disabled={!wallet.account || !isActiveFellow || isPending}
        >
          Claim Salary
        </UpdatedButton>
        {message ? (
          <p
            className={`text-sm leading-6 rounded-lg border px-3 py-2 ${
              message.level === "warning"
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : message.level === "error"
                  ? "border-red-300 bg-red-50 text-red-800"
                  : "border-line bg-wash text-secondary"
            }`}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
