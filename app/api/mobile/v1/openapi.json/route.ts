// GET /api/mobile/v1/openapi.json
// Description OpenAPI de l'API mobile v1 (générée depuis les contrats Zod).
import { NextResponse } from "next/server";
import { buildMobileOpenApi } from "@/lib/contracts/openapi";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json(buildMobileOpenApi(), {
    headers: { "Cache-Control": "public, s-maxage=3600" },
  });
}
