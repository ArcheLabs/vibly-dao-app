import {
  getVibdaoNetworkProfile,
  resolveActiveVibdaoNetwork,
} from "@/lib/vibdao/networks";

function getActiveProfile() {
  return getVibdaoNetworkProfile(
    resolveActiveVibdaoNetwork({
      fallbackNetwork:
        process.env.NEXT_PUBLIC_VIBDAO_NETWORK ?? process.env.VIBDAO_NETWORK,
      fallbackDeployment: process.env.VIBDAO_CONTRACTS_DEPLOYMENT,
      fallbackLocalMode:
        process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true" ||
        process.env.VIBDAO_LOCAL_MODE === "true",
    })
  );
}

export const publicEnv = {
  get NEXT_PUBLIC_VIBDAO_LOCAL_MODE() {
    return process.env.NEXT_PUBLIC_VIBDAO_LOCAL_MODE === "true";
  },
  get NEXT_PUBLIC_VIBDAO_NETWORK() {
    return getActiveProfile().key;
  },
  get NEXT_PUBLIC_VIBDAO_CHAIN_RPC_URL() {
    return getActiveProfile().rpcUrl;
  },
  get NEXT_PUBLIC_VIBDAO_CHAIN_ID() {
    return getActiveProfile().chainId;
  },
  get NEXT_PUBLIC_VIBDAO_CHAIN_NAME() {
    return getActiveProfile().chainName;
  },
  get NEXT_PUBLIC_VIBDAO_NATIVE_TOKEN_SYMBOL() {
    return getActiveProfile().nativeTokenSymbol;
  },
};
