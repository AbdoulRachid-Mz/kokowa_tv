import Link from "next/link";
import { Mail, MapPin, Smartphone } from "lucide-react";
import { legalNavigation, siteNavigation } from "@/lib/routes/navigation";
import { SITE } from "@/lib/site";
import { Brand } from "./brand";

const linkClass =
  "inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

function LinkColumn({ title, links }: { title: string; links: { title: string; url: string }[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <ul className="space-y-3">
        {links.map((link) => (
          <li key={link.url}><Link href={link.url} className={linkClass}>{link.title}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          <div className="col-span-2 space-y-4 lg:col-span-1">
            <Brand className="w-fit" />
            <p className="max-w-sm text-sm text-muted-foreground">{SITE.description}</p>
          </div>
          <LinkColumn title="Explorer" links={siteNavigation} />
          <LinkColumn title="Informations" links={legalNavigation} />
          <div className="col-span-2 sm:col-span-1">
            <h2 className="mb-4 text-sm font-semibold">Contact</h2>
            <ul className="space-y-3">
              <li>
                <a href={`mailto:${SITE.supportEmail}`} className={linkClass}>
                  <Mail className="size-4 shrink-0" aria-hidden /> {SITE.supportEmail}
                </a>
              </li>
              <li>
                <a href={SITE.playStoreUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  <Smartphone className="size-4 shrink-0" aria-hidden /> Application Android
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="size-4 shrink-0" aria-hidden /> {SITE.address}
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t pt-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} {SITE.name}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}
