"use client";

import { useState, useTransition } from "react";
import { useAccount, useSwitchChain } from "wagmi";
import { publicEnv } from "@/lib/vibdao/public-env";
import {
  VIBDAO_NETWORK_COOKIE,
  VIBDAO_NETWORK_ORDER,
  VIBDAO_NETWORKS,
} from "@/lib/vibdao/networks";
import { cn } from "@/lib/utils";

export function NetworkSwitcher() {
  const { chain } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-xs uppercase tracking-[0.14em] text-secondary">
          App Network
        </p>
        <p className="mt-1 text-sm font-medium text-primary">
          {publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {VIBDAO_NETWORK_ORDER.map((networkKey) => {
          const network = VIBDAO_NETWORKS[networkKey];
          const isAppNetwork =
            network.chainId === publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_ID;
          const isWalletNetwork = chain?.id === network.chainId;

          return (
            <button
              key={network.key}
              type="button"
              className={cn(
                "inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                isAppNetwork
                  ? "border-primary bg-primary text-neutral"
                  : "border-line bg-neutral text-primary hover:bg-wash"
              )}
              onClick={() => {
                setError(null);
                document.cookie = `${VIBDAO_NETWORK_COOKIE}=${network.key}; path=/; max-age=31536000; samesite=lax`;
                startTransition(() => {
                  void switchChainAsync({ chainId: network.chainId })
                    .catch((err) => {
                      const message =
                        err instanceof Error
                          ? err.message
                          : "Failed to switch network.";
                      setError(message);
                    })
                    .finally(() => {
                      window.location.reload();
                    });
                });
              }}
            >
              {network.label}
              {isWalletNetwork ? " · Wallet" : ""}
              {isAppNetwork ? " · App" : ""}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-secondary">
        App reads data for the selected startup network; these buttons switch
        your wallet chain to match.
      </p>
      {error ? <p className="text-sm text-negative">{error}</p> : null}
      {isPending ? (
        <p className="text-sm text-secondary">Switching wallet network...</p>
      ) : null}
    </div>
  );
}
