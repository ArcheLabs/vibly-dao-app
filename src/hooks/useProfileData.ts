import { useAccount } from "wagmi";
import Tenant from "@/lib/tenant/tenant";
import { useSmartAccountAddress } from "@/hooks/useSmartAccountAddress";
import { useDelegate } from "@/hooks/useDelegate";
import { useTokenBalance } from "@/hooks/useTokenBalance";
import { useGetDelegatees } from "./useGetDelegatee";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";
import { useVibdaoWalletStatsContext } from "@/contexts/VibdaoWalletStatsContext";

export const useProfileData = () => {
  const { ui } = Tenant.current();
  const { address } = useAccount();
  const isSmartAccountEnabled = ui?.smartAccountConfig?.factoryAddress;

  const { data: delegate, isFetching } = useDelegate({
    address,
  });

  const { data: delegatees } = useGetDelegatees({ address });

  const { data: scwAddress } = useSmartAccountAddress({
    owner: delegate ? (isSmartAccountEnabled ? address : undefined) : undefined,
  });

  const { data: tokenBalance } = useTokenBalance(
    isSmartAccountEnabled ? scwAddress : address
  );
  const vibdaoWalletStats = useVibdaoWalletStatsContext();
  const hasStatement = !!delegate?.statement;

  const canCreateDelegateStatement =
    ui?.toggle("delegates/edit")?.enabled === true;

  return {
    address,
    isFetching: isFetching || vibdaoWalletStats.isFetching,
    tokenBalance: isVibdaoLocalRuntimeEnabled()
      ? (vibdaoWalletStats?.balance ?? 0n)
      : tokenBalance,
    votingPower: isVibdaoLocalRuntimeEnabled()
      ? (vibdaoWalletStats?.votingPower ?? 0n)
      : delegate?.votingPower?.total || 0n,
    delegate,
    scwAddress,
    hasStatement,
    canCreateDelegateStatement,
    delegatees,
  };
};
