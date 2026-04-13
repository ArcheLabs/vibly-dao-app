"use client";

import { FC, PropsWithChildren } from "react";
import { createConfig, WagmiProvider, type Transport } from "wagmi";
import { inter } from "@/styles/fonts";
import { mainnet } from "wagmi/chains";
import Footer from "@/components/Footer";
import { PageContainer } from "@/components/Layout/PageContainer";
import { ConnectKitProvider, getDefaultConfig, SIWEProvider } from "connectkit";
import AgoraProvider from "@/contexts/AgoraContext";
import ConnectButtonProvider from "@/contexts/ConnectButtonContext";
import { VibdaoWalletStatsProvider } from "@/contexts/VibdaoWalletStatsContext";
import { Toaster } from "react-hot-toast";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { siweProviderConfig } from "@/components/shared/SiweProviderConfig";
import Tenant from "@/lib/tenant/tenant";
import { getTransportForChain, toNumericChainId } from "@/lib/utils";
import { hashFn } from "@wagmi/core/query";
import { MiradorProvider } from "@/components/providers/MiradorProvider";
import { shouldEnableMiradorWebClient } from "@/lib/mirador/config";
import {
  getVibdaoChain,
  VIBDAO_NETWORK_ORDER,
  VIBDAO_NETWORKS,
} from "@/lib/vibdao/networks";
import { publicEnv } from "@/lib/vibdao/public-env";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryKeyHashFn: hashFn,
    },
  },
});

const metadata = {
  name: "Agora Next",
  description: "The on-chain governance company",
  url:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_AGORA_BASE_URL!,
  icons: ["https://avatars.githubusercontent.com/u/37784886"],
};
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!;
const { contracts, ui } = Tenant.current();
const shouldHideAgoraBranding = ui.hideAgoraBranding;

// Force a numeric id (handles cases like "eip155:11155420")
const tokenChainId = toNumericChainId(contracts.token.chain.id);

const normalizedTokenChain = { ...contracts.token.chain, id: tokenChainId };
const vibdaoChains = VIBDAO_NETWORK_ORDER.filter((network) => {
  if (network !== "local") return true;
  return publicEnv.NEXT_PUBLIC_VIBDAO_NETWORK === "local";
}).map((network) => getVibdaoChain(VIBDAO_NETWORKS[network]));
const supportedChains = [
  normalizedTokenChain,
  ...vibdaoChains.filter((chain) => chain.id !== normalizedTokenChain.id),
  ...(publicEnv.NEXT_PUBLIC_VIBDAO_LOCAL_MODE ? [] : [mainnet]),
];
const supportedTransports = Object.fromEntries(
  supportedChains.map((chain) => [chain.id, getTransportForChain(chain.id)!])
);

// Create config only on client side to avoid SSR issues with indexedDB
export const config =
  typeof window !== "undefined"
    ? createConfig({
        ...getDefaultConfig({
          walletConnectProjectId: projectId,
          chains: supportedChains,
          transports: supportedTransports,
          appName: metadata.name,
          appDescription: metadata.description,
          appUrl: metadata.url,
          enableFamily: false,
        }),
        ssr: true,
      })
    : createConfig({
        ssr: true,
        chains: supportedChains,
        transports: supportedTransports,
      });

const Web3Provider: FC<
  PropsWithChildren<{
    enableSpeedInsights?: boolean;
    miradorWebApiKey?: string;
  }>
> = ({ children, enableSpeedInsights = false, miradorWebApiKey }) => {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <MiradorProvider
          apiKey={miradorWebApiKey}
          enabled={shouldEnableMiradorWebClient()}
        >
          <SIWEProvider
            {...siweProviderConfig}
            enabled={siweProviderConfig.enabled}
          >
            <ConnectKitProvider options={{ enforceSupportedChains: false }}>
              <body className={inter.variable}>
                <noscript>
                  You need to enable JavaScript to run this app.
                </noscript>
                {/* {namespace === TENANT_NAMESPACES.OPTIMISM && <BetaBanner />} */}

                {/* ConnectButtonProvider should be above PageContainer where DialogProvider is since the context is called from this Dialogs  */}
                <ConnectButtonProvider>
                  <PageContainer>
                    <Toaster />
                    <AgoraProvider>
                      <VibdaoWalletStatsProvider>
                        {children}
                      </VibdaoWalletStatsProvider>
                    </AgoraProvider>
                  </PageContainer>
                </ConnectButtonProvider>
                {!shouldHideAgoraBranding && <Footer />}
                {enableSpeedInsights ? <SpeedInsights /> : null}
              </body>
            </ConnectKitProvider>
          </SIWEProvider>
        </MiradorProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
};

export default Web3Provider;
