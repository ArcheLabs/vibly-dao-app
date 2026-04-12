import { useAccount, useSwitchChain } from "wagmi";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Chain } from "viem/chains";
import Image from "next/image";
import Tenant from "@/lib/tenant/tenant";

export function SwitchNetwork({
  chain,
  closeDialog,
}: {
  chain: Chain;
  closeDialog: () => void;
}) {
  const { ui } = Tenant.current();
  const { chain: connectedChain } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (connectedChain?.id === chain.id) {
      closeDialog();
    }
  }, [connectedChain?.id, chain.id, closeDialog]);

  return (
    <div className="flex flex-col gap-4">
      <Image src={ui.assets.pending} className="w-full" alt="Switch Network" />
      <h1 className="text-2xl font-extrabold text-primary">Switch Networks</h1>
      <p className="text-secondary">
        Wrong network detected, switch to {chain.name} to continue.
      </p>
      <Button
        variant="outline"
        className="font-bold"
        onClick={() => {
          setError(null);
          setIsPending(true);
          void switchChainAsync({ chainId: chain.id })
            .catch((err) => {
              const message =
                err instanceof Error
                  ? err.message
                  : "Failed to switch network.";
              setError(message);
            })
            .finally(() => {
              setIsPending(false);
            });
        }}
      >
        {isPending ? "Switching..." : `Switch to ${chain.name}`}
      </Button>
      <Button variant="ghost" className="text-secondary" onClick={closeDialog}>
        Dismiss
      </Button>
      {error ? <p className="text-sm text-negative">{error}</p> : null}
    </div>
  );
}
