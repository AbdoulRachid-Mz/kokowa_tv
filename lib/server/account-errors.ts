// Erreurs de compte partagées (hors fichier "use server", qui ne peut exporter
// que des fonctions asynchrones).

/** Conflit de compte (e-mail déjà pris, compte désactivé) : message lisible par l'app. */
export class AccountConflictError extends Error {
  readonly status = 409;
}
