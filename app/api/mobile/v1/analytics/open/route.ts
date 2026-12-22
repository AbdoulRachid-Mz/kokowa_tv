// POST /api/mobile/v1/analytics/open
// L'app signale son ouverture (utilisateurs actifs). Anonyme et sans attente :
// la réponse part tout de suite, l'enregistrement se fait après.
import { after } from "next/server";
import { AppOpenBody } from "@/lib/contracts/mobile";
import { recordAppOpen } from "@/lib/server/app-analytics";
import { mobileRoute, readJsonBody } from "@/lib/server/mobile-route";

export const POST = mobileRoute(
  async ({ request, appVersion }) => {
    const body = await readJsonBody(request, AppOpenBody);
    // Pays fourni par l'hébergeur (Vercel, Cloudflare) ; l'adresse IP n'est jamais gardée
    const country = request.headers.get("x-vercel-ip-country") ?? request.headers.get("cf-ipcountry") ?? "";
    const headerVersion = AppOpenBody.shape.appVersion.safeParse(appVersion);

    after(() =>
      recordAppOpen({
        ...body,
        appVersion: body.appVersion ?? (headerVersion.success ? headerVersion.data : undefined),
        country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : undefined,
      }),
    );
    return { data: { accepted: true }, cache: "live" };
  },
  // Limite large : sur réseau mobile, beaucoup de téléphones partagent la même adresse IP
  { methods: ["POST"], rateLimit: { windowMs: 60_000, max: 600 } },
);
