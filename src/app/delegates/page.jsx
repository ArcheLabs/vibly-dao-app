import Tenant from "@/lib/tenant/tenant";
import React, { Suspense } from "react";
import DelegateCardWrapper, {
  DelegateCardLoadingState,
} from "@/components/Delegates/DelegateCardList/DelegateCardWrapper";
import Hero from "@/components/Hero/Hero";
import { TENANT_NAMESPACES } from "@/lib/constants";
import { getMetadataBaseUrl } from "@/app/lib/utils/metadata";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";

export const dynamic = "force-dynamic"; //nuqs does not consider params changes for filters otherwise

export async function generateMetadata({}, parent) {
  if (isVibdaoLocalRuntimeEnabled()) {
    return {
      title: "Participants",
      description:
        "Browse local governance participants. Note: VIB voting power is non-transferable and non-delegable — each participant votes with their own donated power.",
    };
  }

  const { ui } = Tenant.current();
  const page = ui.page("delegates");
  const { title, description, imageTitle, imageDescription } = page.meta;

  const metadataBase = getMetadataBaseUrl();
  const preview = `/api/images/og/generic?title=${encodeURIComponent(
    imageTitle
  )}&description=${encodeURIComponent(imageDescription)}`;

  return {
    metadataBase,
    title: title,
    description: description,
    openGraph: {
      type: "website",
      title: title,
      description: description,
      images: [
        {
          url: preview,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function Page({ searchParams }) {
  return (
    <section>
      <Hero page="delegates" />
      <Suspense fallback={<DelegateCardLoadingState />}>
        <DelegateCardWrapper searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
