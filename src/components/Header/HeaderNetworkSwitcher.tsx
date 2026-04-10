"use client";

import { useEffect, useMemo, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { useSwitchChain } from "wagmi";
import { publicEnv } from "@/lib/vibdao/public-env";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { VibdaoNetworkStatus } from "@/lib/vibdao/availability";
import {
  type VibdaoNetwork,
  parseVibdaoNetwork,
  getImplicitVibdaoNetwork,
  VIBDAO_NETWORK_COOKIE,
  VIBDAO_NETWORK_ORDER,
  VIBDAO_NETWORKS,
} from "@/lib/vibdao/networks";

export function HeaderNetworkSwitcher({
  networkStatuses = VIBDAO_NETWORK_ORDER.map((network) => ({
    network,
    ready: true,
    reasons: [],
  })),
}: {
  networkStatuses?: VibdaoNetworkStatus[];
}) {
  const { switchChainAsync } = useSwitchChain();
  const [isPending, startTransition] = useTransition();

  const activeAppChainId = publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_ID;
  const activeAppChainName = publicEnv.NEXT_PUBLIC_VIBDAO_CHAIN_NAME;
  const activeAppNetwork = publicEnv.NEXT_PUBLIC_VIBDAO_NETWORK;
  const statusMap = useMemo(
    () => new Map(networkStatuses.map((status) => [status.network, status])),
    [networkStatuses]
  );
  const currentStatus = statusMap.get(activeAppNetwork);
  const isCurrentReady = currentStatus?.ready ?? true;
  const firstReadyNetwork = useMemo(
    () =>
      VIBDAO_NETWORK_ORDER.find(
        (network) => statusMap.get(network)?.ready ?? false
      ) ?? null,
    [statusMap]
  );
  const configuredNetwork = parseVibdaoNetwork(
    process.env.NEXT_PUBLIC_VIBDAO_NETWORK
  );
  const defaultNetwork = getImplicitVibdaoNetwork({
    localMode: publicEnv.NEXT_PUBLIC_VIBDAO_LOCAL_MODE,
  });
  const fallbackNetwork =
    (configuredNetwork &&
    (statusMap.get(configuredNetwork)?.ready ?? false)
      ? configuredNetwork
      : null) ??
    firstReadyNetwork ??
    defaultNetwork;

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (isCurrentReady) return;
    if (activeAppNetwork === fallbackNetwork) return;
    if (!(statusMap.get(fallbackNetwork)?.ready ?? false)) return;

    document.cookie = `${VIBDAO_NETWORK_COOKIE}=${fallbackNetwork}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }, [activeAppNetwork, fallbackNetwork, isCurrentReady, statusMap]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "hidden md:inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-wash px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors",
            "text-secondary hover:text-primary hover:bg-neutral"
          )}
        >
          <span className="max-w-[120px] truncate">{activeAppChainName}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-[240px] rounded-[16px] border border-line bg-wash p-6 shadow-newPopover"
      >
        <div className="flex flex-col">
          {VIBDAO_NETWORK_ORDER.map((networkKey) => {
            const network = VIBDAO_NETWORKS[networkKey];
            const status = statusMap.get(networkKey);
            const isReady = status?.ready ?? true;
            const isAppNetwork = network.chainId === activeAppChainId;

            return (
              <DropdownMenuItem
                key={network.key}
                disabled={!isReady || isPending}
                className={cn(
                  "self-stretch h-12 px-4 text-secondary flex items-center rounded-md",
                  isReady
                    ? "cursor-pointer hover:bg-neutral hover:font-bold"
                    : "cursor-not-allowed text-tertiary opacity-60",
                  isAppNetwork && "font-bold text-primary"
                )}
                onClick={() => {
                  if (!isReady) {
                    return;
                  }
                  document.cookie = `${VIBDAO_NETWORK_COOKIE}=${network.key}; path=/; max-age=31536000; samesite=lax`;
                  startTransition(() => {
                    void switchChainAsync({ chainId: network.chainId })
                      .catch(() => {})
                      .finally(() => {
                        window.location.reload();
                      });
                  });
                }}
              >
                {network.label}
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
