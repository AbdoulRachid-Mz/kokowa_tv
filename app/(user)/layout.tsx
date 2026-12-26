import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mon profil", robots: { index: false } };

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return children;
}
