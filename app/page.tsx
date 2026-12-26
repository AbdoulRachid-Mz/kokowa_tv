import type { Metadata } from "next";
import HomePage from "@/components/pages/home/home-page";
import { JsonLd } from "@/components/shared/json-ld";
import { pageMetadata, publisher } from "@/lib/seo";
import { getHomeData } from "@/lib/server/home-data";
import { SITE } from "@/lib/site";

export const revalidate = 180;

const TITLE = "Kokowa TV : la lutte traditionnelle du Niger en direct";

export const metadata: Metadata = {
  ...pageMetadata({ title: TITLE, description: SITE.description, path: "/" }),
  title: { absolute: TITLE },
  authors: [
    { name: "Abdoul Rachid AWAL", url: "https://abdoulrachid.com/" },
    { name: "HAROUNA IDISSA Salifou", url: "https://harounaidissaalifou.com/" },
  ],
  creator: "Abdoul Rachid AWAL",
};

export default async function Home() {
  return (
    <>
      <JsonLd
        items={[
          { "@type": "WebSite", name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: "fr" },
          { ...publisher, email: SITE.supportEmail, sameAs: [SITE.playStoreUrl] },
        ]}
      />
      <HomePage {...await getHomeData()} />
    </>
  );
}
