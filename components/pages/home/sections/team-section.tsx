import Image from "next/image";
import type { PublicTeamMember } from "@/actions/public-team";
import { SectionHeading } from "./section-heading";

export function TeamSection({ members }: { members: PublicTeamMember[] }) {
  if (members.length === 0) return null;

  return (
    <section aria-labelledby="equipe">
      <SectionHeading id="equipe" title="L'équipe Kokowa TV" description="Celles et ceux qui font vivre la plateforme." />
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {members.map((member) => (
          <li key={member.id}>
            <span className="relative block aspect-square overflow-hidden rounded-xl bg-muted">
              <Image
                src={member.profile_image || "/avatar/3dboy.png"}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
            </span>
            <p className="mt-3 font-semibold leading-tight">
              {member.first_name} {member.last_name}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">{member.role}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
