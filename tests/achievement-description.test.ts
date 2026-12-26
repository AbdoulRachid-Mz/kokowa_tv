import { describe, expect, it } from "bun:test";
import { generateAchievementDescription } from "@/lib/achievements";

const data = {
  fighter: { first_name: "Hafissou", last_name: "Hassan" } as any,
  region: { name: "Tillabéri" } as any,
  edition: { edition_number: 47, competition: { name: "Sabre National" } } as any,
  year: 2026,
  position: "2nd",
};

describe("phrase d'un palmarès", () => {
  it("nomme le concours Kirari au lieu d'une place au Sabre", () => {
    expect(generateAchievementDescription({ ...data, type: "kirari" })).toBe(
      "Hafissou Hassan de la région Tillabéri a obtenu 🥈 2ème place au concours Kirari (Sabre National - Édition 47) en 2026.",
    );
  });

  it("garde la phrase d'une place dans la compétition", () => {
    expect(generateAchievementDescription({ ...data, type: "competition" })).toBe(
      "Hafissou Hassan de la région Tillabéri a obtenu 🥈 2ème place en Sabre National - Édition 47 en 2026.",
    );
  });
});
