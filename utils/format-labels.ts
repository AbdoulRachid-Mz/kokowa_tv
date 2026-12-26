// Tous les libellés français des valeurs techniques de la base (statuts, types, places…).
// Une valeur inconnue est affichée telle quelle ; une valeur vide donne "".

const formatter = (labels: Record<string, string>) => (value?: string | null): string =>
  value ? labels[value] ?? value : '';

const STATUS: Record<string, [masculine: string, feminine: string]> = {
  upcoming: ['À venir', 'À venir'],
  ongoing: ['En cours', 'En cours'],
  completed: ['Terminé', 'Terminée'],
  cancelled: ['Annulé', 'Annulée'],
  postponed: ['Reporté', 'Reportée'],
};

/** Statut d'un sous-groupe, ou d'une compétition ou édition avec `feminine`. */
export const formatStatus = (status?: string | null, feminine = false): string =>
  status ? STATUS[status]?.[feminine ? 1 : 0] ?? status : '';

export const formatMatchStatus = formatter({
  scheduled: 'Programmé',
  live: 'En direct',
  round_break: 'En pause',
  completed: 'Terminé',
  cancelled: 'Annulé',
  postponed: 'Reporté',
  reclamation: 'En réclamation',
});

export const formatPhaseType = formatter({
  qualification: 'Qualifications',
  group: 'Phase de groupes',
  knockout: 'Phase éliminatoire',
  quarterfinal: 'Quart de finale',
  semifinal: 'Demi-finale',
  third_place: 'Troisième place',
  final: 'Finale',
});

export const formatMatchResult = formatter({
  fighter1_win: 'Victoire lutteur 1',
  fighter2_win: 'Victoire lutteur 2',
  draw: 'Combat nul',
  cancelled: 'Annulé',
  postponed: 'Reporté',
});

export const formatTransferStatus = formatter({
  pending: 'En attente',
  approved: 'Approuvé',
  rejected: 'Rejeté',
  completed: 'Terminé',
});

export const formatArticleStatus = formatter({
  draft: 'Brouillon',
  published: 'Publié',
  archived: 'Archivé',
});

export const formatArticleType = formatter({
  news: 'Actualité',
  event: 'Événement',
  announcement: 'Annonce',
  highlight: 'Point fort',
  interview: 'Interview',
  analyse: 'Analyse',
});

/** Période d'un sous-groupe. */
export const formatPeriod = formatter({ matin: 'Matin', soir: 'Soir' });

export const formatUserRole = formatter({
  admin: 'Administrateur',
  editor: 'Éditeur',
  user: 'Utilisateur',
  moderator: 'Modérateur',
  fighter_manager: 'Gestionnaire de lutteurs',
});

/** Place courte d'un palmarès (« 1er »). Pour « 1ère place », voir `achievementPosition`. */
export const formatAchievementPosition = formatter({
  '1st': '1er',
  '2nd': '2ème',
  '3rd': '3ème',
  finalist: 'Finaliste',
  semifinalist: 'Demi-finaliste',
  quarterfinalist: 'Quart de finaliste',
});

export const formatVideoCategory = formatter({
  match: 'Combat',
  interview: 'Interview',
  highlights: 'Meilleurs moments',
  training: 'Entraînement',
  documentary: 'Documentaire',
  ceremony: 'Cérémonie',
});

export const formatVideoType = formatter({
  youtube: 'YouTube',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  upload: 'Fichier envoyé',
  rtmp: 'Direct (RTMP)',
});

/** Type d'un fichier ou d'un support publicitaire. */
export const formatFileType = formatter({
  image: 'Image',
  video: 'Vidéo',
  document: 'Document',
  audio: 'Audio',
});

export const formatAdvertisementPosition = formatter({
  header: 'En-tête',
  sidebar: 'Barre latérale',
  footer: 'Pied de page',
  in_content: 'Dans le contenu',
  popup: 'Pop-up',
  banner_top: 'Bannière haut',
  banner_bottom: 'Bannière bas',
  mobile_sticky: 'Fixe sur mobile',
});

export interface LabelInfo {
  label: string;
  icon: string;
  color: string;
}

/** Places d'un palmarès, dans l'ordre d'affichage. */
export const ACHIEVEMENT_POSITIONS: Record<string, LabelInfo> = {
  '1st': { label: '1ère place', icon: '🥇', color: 'bg-yellow-100 text-yellow-800' },
  '2nd': { label: '2ème place', icon: '🥈', color: 'bg-gray-100 text-gray-800' },
  '3rd': { label: '3ème place', icon: '🥉', color: 'bg-orange-100 text-orange-800' },
  finalist: { label: 'Finaliste', icon: '🏆', color: 'bg-purple-100 text-purple-800' },
  semifinalist: { label: 'Demi-finaliste', icon: '🎯', color: 'bg-blue-100 text-blue-800' },
  quarterfinalist: { label: 'Quart-de-finaliste', icon: '⭐', color: 'bg-green-100 text-green-800' },
};

/** Distinctions d'un palmarès. */
export const ACHIEVEMENT_TYPES: Record<string, Omit<LabelInfo, 'color'>> = {
  competition: { label: 'Compétition', icon: '🏆' },
  kirari: { label: 'Kirari', icon: '💪' },
  'fair-play': { label: 'Fair-play', icon: '🤝' },
  point: { label: 'Points', icon: '🎯' },
  walki: { label: 'Walki', icon: '🦶' },
  dance: { label: 'Danse', icon: '💃' },
  tchali_tchali: { label: 'Tchali tchali', icon: '🔥' },
  once_beat: { label: 'Terrassé une seule fois', icon: '👊' },
  best_beaten: { label: 'Meilleur combat', icon: '🥊' },
  other: { label: 'Autre', icon: '🏅' },
};

export const achievementPosition = (position: string): LabelInfo =>
  ACHIEVEMENT_POSITIONS[position] ?? { label: position, icon: '🏅', color: 'bg-gray-100 text-gray-800' };

export const achievementType = (type?: string): Omit<LabelInfo, 'color'> =>
  ACHIEVEMENT_TYPES[type ?? 'other'] ?? { label: type ?? 'Autre', icon: '🏅' };

export const NOTIFICATION_TYPES: Record<string, { label: string; color: string }> = {
  system_notification: { label: 'Système', color: 'bg-gray-100 text-gray-800' },
  match_update: { label: 'Combat', color: 'bg-blue-100 text-blue-800' },
  fighter_update: { label: 'Lutteur', color: 'bg-green-100 text-green-800' },
  competition_update: { label: 'Compétition', color: 'bg-purple-100 text-purple-800' },
  achievement: { label: 'Récompense', color: 'bg-yellow-100 text-yellow-800' },
  message: { label: 'Message', color: 'bg-indigo-100 text-indigo-800' },
};

export const NOTIFICATION_PRIORITIES: Record<string, { label: string; color: string }> = {
  low: { label: 'Basse', color: 'bg-gray-100 text-gray-800' },
  medium: { label: 'Moyenne', color: 'bg-orange-100 text-orange-800' },
  high: { label: 'Haute', color: 'bg-red-100 text-red-800' },
};

/** Élément du site auquel une notification renvoie. */
export const NOTIFICATION_ENTITIES: Record<string, string> = {
  article: 'Article',
  match: 'Combat',
  fighter: 'Lutteur',
  competition: 'Compétition',
  user: 'Utilisateur',
  message: 'Message',
  transfer: 'Transfert',
  video: 'Vidéo',
  edition: 'Édition',
};
