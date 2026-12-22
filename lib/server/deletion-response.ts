// lib/server/deletion-response.ts
import { NextResponse } from "next/server";
import { DeletionError } from "./entity-deletion";

/** Réponse 404/409 d'une suppression refusée, ou null si l'erreur est d'une autre nature. */
export function deletionErrorResponse(error: unknown): NextResponse | null {
  if (!(error instanceof DeletionError)) return null;
  return NextResponse.json({ success: false, error: error.message }, { status: error.status });
}
