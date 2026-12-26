import type { Metadata } from "next";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };

export default function AdminsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
