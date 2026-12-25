// Habillage des pages. Les droits d'accès sont contrôlés par AdminLayout et, surtout,
// par le serveur : ce fichier ne décide que de ce qui s'affiche autour du contenu.

export type PageShell =
  /** En-tête et pied de page du site */
  | "site"
  /** La page fournit son propre habillage (connexion, administration) */
  | "bare";

/** `/ad` correspond à `/ad` et `/ad/lutteurs`, mais pas à `/adresse`. */
export function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function getPageShell(pathname: string): PageShell {
  return isUnder(pathname, "/auth") || isUnder(pathname, "/ad") ? "bare" : "site";
}

/** Pages dont le contenu a besoin de l'utilisateur dès le premier affichage. */
export function needsSession(pathname: string): boolean {
  return isUnder(pathname, "/profile");
}
