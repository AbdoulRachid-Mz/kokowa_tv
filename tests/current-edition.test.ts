import { describe, it, expect } from "bun:test";
import { editionTimeline, nigerToday } from "@/lib/editions/current";

// 25 novembre 2026, 12 h au Niger
const now = new Date("2026-11-25T11:00:00Z");

describe("État d'une édition vu du Niger", () => {
  it("en cours entre ses dates (bornes comprises)", () => {
    expect(editionTimeline("2026-11-25", "2026-11-26", false, now)).toBe("ongoing");
    expect(editionTimeline(new Date("2026-11-24T00:00:00Z"), new Date("2026-11-25T00:00:00Z"), false, now)).toBe("ongoing");
  });

  it("à venir, terminée, et en direct dès qu'un combat est en cours", () => {
    expect(editionTimeline("2026-12-20", "2026-12-27", false, now)).toBe("upcoming");
    expect(editionTimeline("2026-10-31", "2026-11-07", false, now)).toBe("finished");
    expect(editionTimeline("2026-10-31", "2026-11-07", true, now)).toBe("live");
  });

  it("une édition d'un jour sans date de fin", () => {
    expect(editionTimeline("2026-11-25", null, false, now)).toBe("ongoing");
    expect(editionTimeline(null, null, false, now)).toBe("unknown");
  });

  it("utilise la date du Niger, pas celle du serveur (UTC)", () => {
    // 23 h 30 UTC le 24 = déjà 0 h 30 le 25 à Niamey
    expect(nigerToday(new Date("2026-11-24T23:30:00Z"))).toBe("2026-11-25");
    expect(editionTimeline("2026-11-25", "2026-11-26", false, new Date("2026-11-24T23:30:00Z"))).toBe("ongoing");
  });
});
