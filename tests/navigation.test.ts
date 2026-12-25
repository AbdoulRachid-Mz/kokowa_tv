import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getPageShell, needsSession } from "@/lib/routes/config";
import { adminNavigation, findActiveItem, legalNavigation, siteNavigation } from "@/lib/routes/navigation";
import { safeRedirect, signInUrl } from "@/lib/safe-redirect";

/** Vrai si une page existe pour cette adresse, en traversant les groupes `(admins)`. */
function pageExists(url: string, dir = join(process.cwd(), "app")): boolean {
  const segments = url.split("/").filter(Boolean);
  const search = (current: string, rest: string[]): boolean => {
    if (rest.length === 0 && existsSync(join(current, "page.tsx"))) return true;
    const groups = readdirSync(current, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name.startsWith("("));
    if (groups.some((group) => search(join(current, group.name), rest))) return true;
    return rest.length > 0 && existsSync(join(current, rest[0])) && search(join(current, rest[0]), rest.slice(1));
  };
  return search(dir, segments);
}

const adminItems = adminNavigation.flatMap((group) => group.items);

describe("menus", () => {
  test("chaque entrée mène à une page existante", () => {
    const urls = [...siteNavigation, ...legalNavigation, ...adminItems].map((item) => item.url);
    expect(urls.filter((url) => !pageExists(url))).toEqual([]);
    expect(pageExists("/page-inexistante")).toBe(false);
  });

  test("une seule entrée active, la plus précise", () => {
    expect(findActiveItem(adminItems, "/ad/messages/reports")?.title).toBe("Signalements");
    expect(findActiveItem(adminItems, "/ad/messages")?.title).toBe("Messages");
    expect(findActiveItem(adminItems, "/ad/fighters/12/edit")?.title).toBe("Lutteurs");
    expect(findActiveItem(adminItems, "/ad")?.title).toBe("Tableau de bord");
    expect(findActiveItem(adminItems, "/ad/inconnu")).toBeUndefined();
    expect(findActiveItem(siteNavigation, "/")).toBeUndefined();
  });
});

describe("habillage", () => {
  test("connexion et administration n'ont pas l'en-tête du site", () => {
    expect(getPageShell("/auth/sign-in")).toBe("bare");
    expect(getPageShell("/ad")).toBe("bare");
    expect(getPageShell("/ad/fighters/create")).toBe("bare");
    expect(getPageShell("/adresse")).toBe("site");
    expect(getPageShell("/profile/edit")).toBe("site");
    expect(needsSession("/profile/edit")).toBe(true);
    expect(needsSession("/matches")).toBe(false);
  });
});

describe("retour après connexion", () => {
  test("garde les adresses du site", () => {
    expect(safeRedirect("/matches/12?tab=live#c")).toBe("/matches/12?tab=live#c");
    expect(signInUrl("/ad/matches?x=1")).toBe("/auth/sign-in?redirect=%2Fad%2Fmatches%3Fx%3D1");
  });

  test("refuse de sortir du site ou de boucler sur la connexion", () => {
    for (const url of [
      null, "", "https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/./\\evil.test",
      "/a/..//evil.test", "javascript:alert(1)", "/auth/sign-in?redirect=/ad",
    ]) {
      expect(safeRedirect(url)).toBe("/");
    }
  });
});
