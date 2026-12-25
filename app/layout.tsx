// app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { AppSettingsProvider } from "@/contexts/app-settings-context";
import { ThemeProvider } from "@/providers/theme-provider";
import { MainLayout } from "@/components/layout/main-layout";
import QueryProvider from "@/providers/query-provider";
import { Suspense } from "react";
import { SITE } from "@/lib/site";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.name,
    template: `%s | ${SITE.name}`
  },
  icons: {
    icon: SITE.logo,
  },
  description: "Kokowa TV — Plateforme officielle de gestion, de couverture en direct et de diffusion de la lutte traditionnelle nigérienne (Sabre National). Back-office administratif, scores temps réel, API mobile et gestion des palmarès.",
  keywords: ["lutte", "traditionnelle", "kokowa", "sabre national", "compétition", "sport", "match", "lutteur", "combat", "niger", "palmares", "temps reel"],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE.url,
    title: SITE.name,
    description: "Kokowa TV — Plateforme officielle de gestion, de couverture en direct et de diffusion de la lutte traditionnelle nigérienne (Sabre National).",
    siteName: SITE.name,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: "Kokowa TV — Plateforme officielle de gestion, de couverture en direct et de diffusion de la lutte traditionnelle nigérienne (Sabre National).",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${inter.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <AuthProvider>
              <AppSettingsProvider>
                <Suspense fallback={null}>
                  <MainLayout>
                    {children}
                  </MainLayout>
                </Suspense>
              </AppSettingsProvider>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}