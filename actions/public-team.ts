"use server";

import { query } from "@/lib/db/neon-client";
import type { TeamMember } from "@/types";

export type PublicTeamMember = Pick<
  TeamMember,
  "id" | "first_name" | "last_name" | "role" | "is_lead" | "bio" | "quote" | "profile_image" | "years_experience" | "expertise"
>;

/** Équipe affichée sur l'accueil : colonnes choisies une à une, sans e-mail ni téléphone. */
export async function getPublicTeam(): Promise<PublicTeamMember[]> {
  return query<PublicTeamMember>(
    `SELECT id, first_name, last_name, role, is_lead, bio, quote, profile_image, years_experience, expertise
     FROM team_members
     WHERE is_active = TRUE
     ORDER BY position_order ASC, joined_date ASC
     LIMIT 4`,
  );
}
