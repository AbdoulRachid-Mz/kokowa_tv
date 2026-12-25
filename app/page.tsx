import HomePage from "@/components/pages/home/home-page";
import { Metadata } from "next";
import { getHomeData } from "@/lib/server/home-data";
import { SITE } from "@/lib/site";

export const revalidate = 180;
const appLogo = SITE.logo;
const appUrl = SITE.url;
const TITLE = "Kokowa TV : la lutte traditionnelle du Niger en direct";

// cache page
export const metadata: Metadata = {
  title: TITLE,
  description: SITE.description,
  keywords: [
    "lutte traditionnelle",
    "kokowa",
    "Niger",
    "sabre national",
    "combats en direct",
    "résultats de lutte",
  ],
  authors: [
    { name: "Abdoul Rachid AWAL", url: "https://abdoulrachid.com/" },
    { name: "HAROUNA IDISSA Salifou", url: "https://harounaidissaalifou.com/" },
  ],
  creator: "Abdoul Rachid AWAL",
  publisher: "Kokowa TV",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: appUrl,
    siteName: "Kokowa TV",
    title: TITLE,
    description: SITE.description,
    images: [
      {
        url: appLogo,
        width: 1200,
        height: 630,
        alt: "Kokowa TV - Plateforme de lutte traditionnelle Nigerienne",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: SITE.description,
    images: [appLogo],
  },
};

export default async function Home() {
  return <HomePage {...await getHomeData()} />;
}
