"use client";

import { useEffect, useState } from "react";
import { parseEther } from "viem";
import { usePublicClient } from "wagmi";
import type { ClientContracts } from "@/lib/vibdao/contracts";
import type { FriendlyError } from "@/lib/vibdao/errors";
import { formatTokenAmount } from "@/lib/vibdao/format";
import { getPublicClient } from "./useWallet";
import { useOnchainAction } from "./useOnchainAction";

type FaucetCardProps = {
  contracts: ClientContracts;
};

export function FaucetCard({ contracts }: FaucetCardProps) {
  const dotAddress = contracts.addresses.dot;
  const { wallet, isPending, run } = useOnchainAction(
    contracts.chainId,
    contracts.rpcUrl
  );
  const publicClient = usePublicClient({ chainId: contracts.chainId });
  const [amount, setAmount] = useState("100");
  const [balance, setBalance] = useState<string | null>(null);
  const [message, setMessage] = useState<FriendlyError | null>(null);
  const isNativeDonation = contracts.donationAsset.type === "native";
  const isErc20Unavailable = !isNativeDonation && !dotAddress;

  useEffect(() => {
    if (isNativeDonation || !dotAddress || !wallet.account) return;

    const fallbackPublicClient = getPublicClient(
      contracts.chainId,
      contracts.rpcUrl
    );
    void (publicClient ?? fallbackPublicClient)
      .readContract({
        address: dotAddress,
        abi: contracts.abi.dot,
        functionName: "balanceOf",
        args: [wallet.account],
      })
      .then((bal) => setBalance((bal as bigint).toString()))
      .catch(() => setBalance(null));
  }, [
    contracts.abi.dot,
    contracts.chainId,
    contracts.rpcUrl,
    dotAddress,
    isNativeDonation,
    publicClient,
    wallet.account,
    isPending,
  ]);

  const mint = () => {
    void run({
      onWrite: async ({ account, walletClient }) => {
        if (isNativeDonation) {
          throw new Error("This network uses the native token for donations.");
        }
        if (!dotAddress) {
          throw new Error("The ERC20 donation asset is not configured.");
        }
        const parsed = parseEther(amount || "0");
        if (parsed <= 0n) throw new Error("Enter a valid amount");

        return walletClient.writeContract({
          account,
          address: dotAddress,
          abi: contracts.abi.dot,
          functionName: "mint",
          args: [account, parsed],
        });
      },
      onSuccess: async () => {
        setMessage({
          text: `Minted ${amount} DOT to your wallet.`,
          level: "info",
        });
      },
      switchedMessage: "Network switched. Click again to continue.",
    });
  };

  if (isNativeDonation) {
    return null;
  }

  if (isErc20Unavailable) {
    return (
      <div className="flex flex-col gap-4">
        <h3 className="text-xl font-semibold text-primary">
          Faucet Unavailable
        </h3>
        <p className="text-sm leading-6 text-secondary">
          The ERC20 donation asset is not configured for this network.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-semibold text-primary">
          {contracts.donationAsset.symbol} Faucet
        </h3>
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-secondary">
          Mint test {contracts.donationAsset.symbol} tokens to your connected
          wallet. These tokens can then be donated to receive VIB voting power.
        </p>

        {wallet.account && balance !== null && (
          <div className="flex items-center justify-between gap-4 rounded-lg border border-line bg-wash px-4 py-3">
            <span className="text-sm text-secondary">
              Your {contracts.donationAsset.symbol} Balance
            </span>
            <strong className="text-lg font-semibold text-primary">
              {formatTokenAmount(balance)}
            </strong>
          </div>
        )}

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-secondary">
            Amount ({contracts.donationAsset.symbol})
          </span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            type="number"
            min="1"
            step="1"
            className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-primary outline-none transition-colors focus:border-primary"
          />
        </label>

        <button
          className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
          onClick={mint}
          disabled={!wallet.account || isPending}
        >
          {isPending ? "Minting..." : `Mint ${contracts.donationAsset.symbol}`}
        </button>

        {!wallet.account && (
          <p className="text-sm leading-6 text-secondary">
            Connect your wallet to use the faucet.
          </p>
        )}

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
