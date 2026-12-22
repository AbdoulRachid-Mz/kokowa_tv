// API Route
// https://nextjs.org/docs/api-routes/introduction
import { getAllCookies } from "@/actions/cookies";
import { NextResponse } from "next/server";

export async function GET() {
    // Jamais les valeurs : le cookie de session est httpOnly, donc caché au JavaScript
    const cookies = (await getAllCookies()).map(({ name }) => ({ name }));
  return NextResponse.json({ cookies });
}
