import { describe, expect, test } from "bun:test";
import { formatMatchStatus, formatPhaseType, formatStatus, formatTransferStatus } from "@/utils/format-labels";
import { MatchStatus } from "@/lib/contracts/mobile";

describe("libellés français", () => {
  test("chaque statut de combat a un libellé", () => {
    for (const status of MatchStatus.options) expect(formatMatchStatus(status)).not.toBe(status);
    expect(formatMatchStatus("reclamation")).toBe("En réclamation");
  });

  test("les compétitions et les éditions sont au féminin", () => {
    expect(formatStatus("completed")).toBe("Terminé");
    expect(formatStatus("completed", true)).toBe("Terminée");
  });

  test("valeur vide ou inconnue", () => {
    expect(formatPhaseType(undefined)).toBe("");
    expect(formatTransferStatus("autre")).toBe("autre");
  });
});
