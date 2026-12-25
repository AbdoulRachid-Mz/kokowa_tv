import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Brand({ href = "/", className, onClick }: { href?: string; className?: string; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn("flex shrink-0 items-center gap-2 rounded-md font-bold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", className)}
    >
      {/* Le logo est dessiné en noir : il garde un fond blanc dans les deux thèmes */}
      <span className="flex h-9 w-12 items-center justify-center overflow-hidden rounded-md border bg-white p-0.5">
        <Image src={SITE.logo} alt="" width={48} height={28} className="h-auto w-full" />
      </span>
      <span className="whitespace-nowrap text-base sm:text-lg">{SITE.name}</span>
    </Link>
  );
}
