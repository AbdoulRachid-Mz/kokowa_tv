// Identité du site : une seule source pour le nom, la description et les contacts publics.
export const SITE = {
  name: "Kokowa TV",
  /** Adresse officielle, à changer ici le jour où un nom de domaine est acheté */
  url: "https://kokowa-tv-nextjs-app.vercel.app",
  description:
    "La lutte traditionnelle nigérienne en direct : combats, résultats, lutteurs et compétitions.",
  supportEmail: "support@kokowatv.com",
  address: "Tahoua, Niger",
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.kokowatv.app",
  logo: "/logo/primary.jpeg",
  /** Aperçu 1200 × 630 affiché quand un lien du site est partagé */
  shareImage: "/images/partage.jpg",
  /** Arène affichée sur l'accueil et partout où il manque une couverture */
  defaultCover: "/images/arene-niger.webp",
} as const;
