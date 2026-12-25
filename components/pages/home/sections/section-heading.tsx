import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeadingProps {
  id: string;
  title: string;
  description?: string;
  link?: { href: string; label: string };
}

export function SectionHeading({ id, title, description, link }: SectionHeadingProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-6">
      <div>
        <h2 id={id} className="text-balance text-xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex items-center gap-1 rounded text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {link.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
