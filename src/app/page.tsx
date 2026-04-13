export const dynamic = "force-dynamic";

import Tenant from "@/lib/tenant/tenant";
import ProposalsHome from "@/components/Proposals/ProposalsHome";
import ComingSoonPage from "@/app/coming-soon/page";
import { getMetadataBaseUrl } from "@/app/lib/utils/metadata";
import { isVibdaoLocalRuntimeEnabled } from "@/lib/vibdao/runtime";
import { redirect } from "next/navigation";

export async function generateMetadata() {
  if (isVibdaoLocalRuntimeEnabled()) {
    return {
      title: "Governance",
      description:
        "Local governance workspace powered by Agora routes and VibDAO data.",
    };
  }

  const { ui } = Tenant.current();

  const page = ui.page("proposals");
  const { title, description, imageTitle, imageDescription } = page!.meta;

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

export default async function Home() {
  if (isVibdaoLocalRuntimeEnabled()) {
    redirect("/proposals");
  }

  const { ui } = Tenant.current();

  // Check if coming-soon is enabled
  const comingSoonEnabled = ui.toggle("coming-soon")?.enabled;

  if (comingSoonEnabled) {
    return <ComingSoonPage />;
  }

  return <ProposalsHome />;
}
