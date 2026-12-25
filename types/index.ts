// import { User } from "./auth";


// Types de base avec timestamps
export type ViewMode = "grid" | "list" | "compact" | "carousel";
export type viewMode = ViewMode;

export interface BaseEntity {
  id: number;
  created_at: string;
  updated_at?: string;
}

// Région
export interface Region extends BaseEntity {
  name: string;
  code: string;
  description?: string;
  flag_image?: string;
  stadium_name?: string,
  stadium_image?: string,
  color?: string;
  total_fighters?: number;
  total_champions?: number;

  fighters?: Fighter[];
  coach?: Coach[]
}

// Lutteur
export interface Fighter extends BaseEntity {
  first_name: string;
  last_name: string;
  nickname?: string;
  slug: string;
  birth_date?: string;
  birth_place?: string;
  region_id?: number;
  height?: number;
  weight?: number;
  profile_image?: string;
  cover_image?: string;
  bio?: string;
  fighting_style?: string;
  debut_year?: number;
  ranking: number;
  is_active: boolean;
  is_champion: boolean;
  social_links?: any;
  
  // Relations
  region?: Region;
  achievements?: FighterAchievement[];
  matches?: Match;
  total_matches?: number;
  total_wins?: number;
  total_losses?: number;
}

// Palmarès des lutteurs
export interface FighterAchievement extends BaseEntity {
  fighter_id: number;
  region_id: number;
  title: string;
  edition_id: number;
  year: number;
  position: '1st' | '2nd' | '3rd' | 'finalist' | 'semifinalist' | 'quarterfinalist';
  type?: 'competition' | 'kirari' | 'fair-play' | 'point' | 'walki' | 'dance' | 'tchali_tchali' | 'once_beat' | 'best_beaten' | 'other';
  description?: string;
  medal_image?: string;
  dynamic_description?: string;

  fighter?: Fighter;
  region?: Region;
  edition?: CompetitionEdition;
}

export interface RefereeFilters {
  search?: string;
  page?: number;
  limit?: number;
  region_id?: number;
  is_active?: boolean;
  certification_level?: string;
  experience_min?: number;
  
  with_region?: boolean;
  with_sub_groups?: boolean;
}

// Arbitre
export interface Referee extends BaseEntity {
  first_name: string;
  last_name: string;
  nickname?: string;
  birth_date?: string;
  region_id?: number;
  profile_image?: string;
  license_number?: string;
  certification_level?: string;
  experience_years?: number;
  is_active: boolean;
  social_links?: any;
  
  // Relations
  region?: Region;
  sub_groups?: SubGroup[];
  total_sub_groups_assigned?: number;
}

// Ceinture
export interface Belt extends BaseEntity {
  color: string;
  is_active: boolean;
}

// Compétition
export interface Competition extends BaseEntity {
  name: string;
  slug?: string;
  description?: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'postponed';
  featured_image?: string;
  is_active?: boolean;
  
  // Relations
  editions?: CompetitionEdition[];
}

// Édition de compétition (mis à jour - phase_order UNIQUE)
export interface CompetitionEdition extends BaseEntity {
  competition_id: number;
  edition_number: number; // UNIQUE dans la table
  year: number;
  theme?: string;
  start_date?: string;
  end_date?: string;
  winner_fighter_id?: number;
  winner_region_id?: number;
  region_id?: number;
  total_participants: number;
  prize_pool?: number;
  registration_deadline?: string;
  is_active?: boolean;
  
  // Relations
  competition?: Competition;
  winner_fighter?: Fighter;
  winner_region?: Region;
  region?: Region;
  fighters?: EditionFighter[];
  regions?: EditionRegion[];
  phases?: Phase[];
  
  // Stats
  phases_count?: number;
  fighters_count?: number;
  regions_count?: number;
  matches_count?: number;
}


// Lutteur participant à une édition
export interface EditionFighter extends BaseEntity {
  edition_id: number;
  fighter_id: number;
  region_id: number;
  registration_date: string;
  is_champion?: boolean; // NOUVEAU
  is_eliminated?: boolean; // NOUVEAU
  status: 'registered' | 'qualified' | 'disqualified' | 'withdrawn';  
  // Relations
  edition?: CompetitionEdition;
  fighter: Fighter;
  region?: Region;
}

// Région participante à une édition
export interface EditionRegion extends BaseEntity {
  edition_id: number;
  region_id: number;
  registration_date: string;
  status: 'registered' | 'approved' | 'rejected';
  is_eliminated?: boolean; // NOUVEAU
  points?: number; // NOUVEAU
  
  // Relations
  edition?: CompetitionEdition;
  region: Region;
}

// Phase de compétition
export interface Phase extends BaseEntity {
  edition_id: number;
  name: string;
  phase_order: number;
  phase_type: 'qualification' | 'group' | 'knockout' | 'quarterfinal' | 'semifinal' | 'final' | 'third_place';
  description?: string;
  start_date?: string;
  end_date?: string;
  is_completed: boolean;
  is_active?: boolean;
  
  // Relations
  edition?: CompetitionEdition;
  groups?: PhaseGroup[];

  // Stats
  groups_count?: number;
  groups_completed_count?: number;
  sub_groups_count?: number;
  matches_count?: number;
}

// Groupe de phase
export interface PhaseGroup extends BaseEntity {
  phase_id: number;
  name: string;
  group_order: number;
  description?: string;
  is_completed: boolean;
  is_active?: boolean;
  date?: string; // NOUVEAU
  
  // Relations
  phase?: Phase;
  sub_groups?: SubGroup[];

  // Stats
  sub_groups_count?: number;
  sub_groups_completed_count?: number;
  matches_count?: number;
}

// Sous-groupe
export interface SubGroup extends BaseEntity {
  group_id: number;
  name: string;
  sub_group_order: number;
  description?: string;
  region1_id?: number;
  region2_id?: number;
  belt_region1?: number;
  belt_region2?: number;
  main_referee_id?: number;
  is_completed: boolean;
  is_active?: boolean;

  period?: 'matin' | 'soir'; // NOUVEAU
  score_region1?: number; // NOUVEAU
  score_region2?: number; // NOUVEAU
  nulls?: number; // NOUVEAU
  status?: 'upcoming' |'ongoing' |'completed' |'cancelled' |'postponed';
  video_url?: string;
  
  // Relations
  group?: PhaseGroup;
  region1?: Region;
  region2?: Region;
  belt1?: Belt;
  belt2?: Belt;
  main_referee?: Referee;
  matches?: Match[];
  
  // Stats
  matches_count?: number;
  matches_completed_count?: number;
  fighters_count?: number;
  
  edition_fighters?: Fighter[];
  edition_regions?: Region[];
}

// Match
export interface Match extends BaseEntity {
  sub_group_id: number;
  referee_id?: number | null;
  match_number?: number;
  match_date: string;
  start_time?: string;
  end_time?: string;

  // Participants
  fighter1_id?: number;
  fighter2_id?: number;

  fighter1_initial_state?: 'eliminated' | 'not_eliminated';
  fighter2_initial_state?: 'eliminated' | 'not_eliminated';
  initial_state?: JSON;

  // Résultat
  winner_fighter_id?: number;
  loser_fighter_id?: number;

  // Score
  match_result?: 'fighter1_win' | 'fighter2_win' | 'draw' | 'cancelled' | 'postponed';
  total_duration?: string;
  break_count: number;
  status: 'scheduled' | 'live' | 'round_break' | 'completed' | 'cancelled' | 'postponed' | 'reclamation';
  is_active?: boolean;

  // Informations supplémentaires
  audience_count?: number;
  video_url?: string;
  live_stream_url?: string;
  notes?: string;

  // Relations
  sub_group?: SubGroup;
  fighter1?: Fighter;
  fighter2?: Fighter;
  winner_fighter?: Fighter;
  loser_fighter?: Fighter;
  cards?: FighterCard[];
  referee?: Referee;
}

// Carton de match
export interface FighterCard extends BaseEntity {
  fighter_id: number;
  match_id: number;
  card_type: 'yellow' | 'red';
  card_reason?: string;
  minute_given?: string;
  is_cancelled: boolean;
  
  // Relations
  fighter?: Fighter;
  match?: Match;
}

// types/index.ts - Ajouter ces types
export interface FighterTransfer {
  id: number;
  fighter_id: number;
  fighter?: Fighter;
  from_region_id: number;
  from_region?: Region;
  to_region_id: number;
  to_region?: Region;
  transfer_date: string;
  transfer_reason?: string;
  transfer_fee?: number;
  contract_duration?: number; // en mois
  is_permanent: boolean;
  approved_by_user_id?: number;
  approved_by_user?: User;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  created_at: string;
}

// Membre de l'équipe
export interface TeamMember extends BaseEntity {
  first_name: string;
  last_name: string;
  nickname?: string;
  email: string;
  phone?: string;
  role: string;
  department?: string;
  specialization?: string;
  profile_image?: string;
  cover_image?: string;
  bio?: string;
  quote?: string;
  social_links?: any;
  badges?: any;
  expertise?: any;
  languages?: any;
  is_lead: boolean;
  is_active: boolean;
  years_experience: number;
  projects_count: number;
  contributions_count: number;
  position_order: number;
  availability?: string;
  joined_date: string;
  last_active?: string;

  // Relations
  achievements?: TeamAchievement[];
}

// Accomplissement d'équipe
export interface TeamAchievement extends BaseEntity {
  team_member_id: number;
  title: string;
  description?: string;
  achievement_date?: string;
  category?: string;
  icon?: string;
  color?: string;

  // Relations
  team_member?: TeamMember;
}

// Message
export interface Message extends BaseEntity {
  content: string;
  message_type: 'comment' | 'direct_message' | 'group_message' | 'match_commentary' | 'system_notification';
  entity_type?: 'article' | 'match' | 'fighter' | 'competition' | 'user';
  entity_id?: number;
  author_id: number;
  recipient_id?: number;
  parent_message_id?: number;
  is_read: boolean;
  is_active?: boolean;
  is_deleted: boolean;
  like_count: number;
  images?: string[];
  video_url?: string;
  audio_url?: string;
  
  // Relations
  author?: User;
  recipient?: User;
  parent_message?: Message;
  likes?: Interaction;
}

export interface Notification extends BaseEntity {
  user_id: number;
  title: string;
  message: string;
  notification_type: 'match_update' | 'fighter_update' | 'competition_update' | 'system_notification' | 'achievement' | 'message';
  entity_type?: 'article' | 'match' | 'fighter' | 'competition' | 'user' | 'message';
  entity_id?: number;
  is_read: boolean;
  action_url?: string;
  priority: 'low' | 'medium' | 'high';
  expires_at?: string;
  
  // Relations
  user?: User;
}

export interface NotificationFilters extends BaseFilters {
  user_id?: number;
  notification_type?: 'match_update' | 'fighter_update' | 'competition_update' | 'system_notification' | 'achievement' | 'message';
  is_read?: boolean;
  priority?: 'low' | 'medium' | 'high';
  with_user?: boolean;
}

// Article
export interface Article extends BaseEntity {
  title: string;
  slug: string;
  type: 'news' | 'event' | 'announcement' | 'highlight' | 'interview' | 'analyse';
  excerpt?: string;
  content: string;
  featured_image?: string;
  author_id: number;
  status: 'draft' | 'published' | 'archived';
  language: 'fr' | 'ha' | 'en';
  view_count: number;
  like_count: number;
  share_count: number;
  meta_title?: string;
  meta_description?: string;
  published_at?: string;
  
  // Relations
  author?: User;
  // Media relations – typed by file_type
  images?: Media[];
  videos?: Media[];
  documents?: Media[];
  audios?: Media[];

  // Reverse relations
  messages?: Message[];
  interactions?: Interaction[];
}

// Média
export interface Media extends BaseEntity {
  title: string;
  file_path: string;
  file_type: 'image' | 'video' | 'document' | 'audio';
  mime_type?: string;
  file_size?: number;
  alt_text?: string;
  description?: string;
  uploader_id: number;
  is_featured: boolean;
  entity_type?: string;
  entity_id?: number;
  
  // Relations
  uploader?: User;
}

export interface MobileMedia extends Media {
   title: string;
  filePath: string;
  fileType: 'image' | 'video' | 'document' | 'audio';
  mimeType?: string;
  fileSize?: number;
  altText?: string;
  description?: string;
  uploaderId: number;
  isFeatured: boolean;
  entityType?: string;
  entityId?: number;
  
  // Relations
  uploader?: User;
}

// Vidéo
export interface Video extends BaseEntity {
  title: string;
  slug: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  duration?: number;
  type: 'youtube' | 'facebook' | 'tiktok' | 'rtmp' | 'upload' | 'vimeo';
  category: 'match' | 'interview' | 'highlights' | 'training' | 'documentary' | 'ceremony';
  view_count: number;
  like_count: number;
  is_live: boolean;
  is_featured: boolean;
  published_at?: string;
}

export type EntityType = 'article' | 'video' | 'user' | 'region' | 'competition' | 'match' | 'fighter' | 'coach' | 'referee' | 'message' | 'interaction' | 'setting' | 'team_member';
export type InteractionType = 'like' | 'view' | 'share' | 'bookmark' | 'follow';

// Interaction
export interface Interaction extends BaseEntity {
  user_id: number;
  entity_type: EntityType;
  entity_id: number;
  interaction_type: InteractionType;
  
  // Relations
  user?: User;
}

// Types pour les réponses paginées
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Types pour les filtres
export interface BaseFilters {
  search?: string;
  relations?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface RegionFilters extends BaseFilters {
  code?: string;
  with_fighters?: boolean;
  with_coach?: boolean;
  with_competitions?: boolean;
  fighter_count_min?: number;
  fighter_count_max?: number;
  not_in_edition?: number;
}

export interface FighterFilters extends BaseFilters {
  region_id?: number;
  is_active?: boolean;
  is_champion?: boolean;
  min_ranking?: number;
  max_ranking?: number;
  with_region?: boolean;
  with_achievements?: boolean;
  with_transfers?: boolean;
  not_in_edition?: number;
}

export interface FighterAchievementFilters extends BaseFilters {
  fighter_id?: number;
  region_id?: number;
  edition_id?: number;
  year?: number;
  position?: string;
  with_fighter?: boolean;
  with_region?: boolean;
  with_edition?: boolean;
}

export interface RefereeFilters extends BaseFilters {
  region_id?: number;
  is_active?: boolean;
  certification_level?: string;
  experience_min?: number;
  with_region?: boolean;
}

// Coach
export interface Coach extends BaseEntity {
  first_name: string;
  last_name: string;
  nickname?: string;
  region_id: number;
  birth_date?: string;
  profile_image?: string;
  license_number?: string;
  certification_level?: string;
  experience_years?: number;
  specialties?: string;
  is_active: boolean;
  social_links?: any;

  // Relations
  region?: Region;
}
export interface CoachFilters extends BaseFilters {
  region_id?: number;
  is_active?: boolean;
  certification_level?: string;
  experience_min?: number;
  with_region?: boolean;
}



export interface BeltFilters extends BaseFilters {
  color?: string;
  is_active?: boolean;
}

export interface CompetitionFilters extends BaseFilters {
  search?: string;
  page?: number;
  limit?: number;
  status?: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'postponed' | string;
  region_id?: number;
  is_active?: boolean;
  
  // NOUVEAUX FILTRES BASÉS SUR COMPETITION_EDITIONS
  edition_year?: number; 

  date_from?: string; // Basé sur c.created_at (ou c.start_date si disponible)
  date_to?: string;
  
  with_region?: boolean;
  with_editions?: boolean;
  with_phases?: boolean;
  with_matches?: boolean;
}

export interface EditionFilters extends BaseFilters {
  competition_id?: number;
  year?: number;
  with_competition?: boolean;
  is_active?: boolean;
  with_fighters?: boolean;
  with_regions?: boolean;
  with_phases?: boolean;
  region_id?: number;
  offset?: number;
  with_groups?: boolean;
with_subGroups?: boolean;
with_matches?: boolean;
}

export interface PhaseFilters extends BaseFilters {
  edition_id?: number;
  search?: string;
  page?: number;
  limit?: number;
  is_active?: boolean;
  phase_type?: 'qualification' | 'group' | 'knockout' | 'quarterfinal' | 'semifinal' | 'final';
  is_completed?: boolean;
  with_edition?: boolean;
  with_groups?: boolean;
  with_subGroups?: boolean;
  with_matches?: boolean;
}

export interface PhaseGroupFilters extends BaseFilters {
  phase_id?: number;
  is_completed?: boolean;
  is_active?: boolean;
  date_from?: string; // NOUVEAU
  date_to?: string; // NOUVEAU
  with_phase?: boolean;
  with_subGroups?: boolean;
  with_matches?: boolean;
}

export interface SubGroupFilters extends BaseFilters {
  group_id?: number;
  region1_id?: number;
  region2_id?: number;
  belt_region1?: number;
  belt_region2?: number;
  main_referee_id?: number;
  is_completed?: boolean;
  period?: 'matin' | 'soir'; // NOUVEAU
  status?: 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'postponed';
  is_active?: boolean;
  with_group?: boolean;
  with_matches?: boolean;
  with_regions?: boolean;
  with_belts?: boolean;
  with_referee?: boolean;
  with_edition_fighters?: boolean;
  with_edition_regions?: boolean;
}

/** Regroupement des statuts utilisé par les onglets de la page des combats */
export type MatchStatusGroup = 'all' | 'live' | 'upcoming' | 'completed';
export type MatchStatusCounts = Record<MatchStatusGroup, number>;

export interface MatchFilters extends BaseFilters {
  /** Ajoute les totaux par groupe à la réponse et trie : en direct, à venir, puis résultats récents */
  status_group?: MatchStatusGroup;
  sub_group_id?: number;
  edition_id?: number;
  phase_id?: number;
  group_id?: number;
  competition_id?: number;
  status?: 'scheduled' | 'live' | 'round_break' | 'completed' | 'cancelled' | 'postponed' | 'reclamation';
  date?: string;
  date_from?: string;
  date_to?: string;
  is_active?: boolean;
  with_sub_group?: boolean;
  with_fighters?: boolean;
  with_winner?: boolean;
  with_cards?: boolean;
  period?: 'today' | 'week' | 'month' | 'matin' | 'soir';
}

export interface EditionFighterFilters extends BaseFilters {
  edition_id?: number;
  fighter_id?: number;
  region_id?: number;
  status?: string;
  with_fighter: boolean;
  with_region?: boolean;
  with_edition?: boolean;
  is_champion?: boolean; // NOUVEAU
  is_eliminated?: boolean; // NOUVEAU
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface EditionRegionFilters extends BaseFilters {
  edition_id?: number;
  region_id?: number;
  status?: string;
  with_region: boolean;
  with_edition?: boolean;
  is_eliminated?: boolean; // NOUVEAU
  points_min?: number; // NOUVEAU
  points_max?: number; // NOUVEAU
}

export interface FighterCardFilters extends BaseFilters {
  fighter_id?: number;
  match_id?: number;
  card_type?: string;
  is_cancelled?: boolean;
  with_fighter?: boolean;
  with_match?: boolean;
}

export interface FighterTransferFilters {
  fighter_id?: number;
  from_region_id?: number;
  to_region_id?: number;
  status?: string;
  date_from?: string;
  date_to?: string;
  with_fighter?: boolean;
  with_regions?: boolean;
  with_approver?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Archive types
export interface ArchiveFighterAchievement extends BaseEntity {
  fighter_id: number;
  region_id: number;
  title: string;
  edition_id: number;
  year: number;
  position: '1st' | '2nd' | '3rd' | 'finalist' | 'semifinalist' | 'quarterfinalist';
  description?: string;
  medal_image?: string;
  archived_at: string;
  type?: 'competition' | 'kirari' | 'fair-play' | 'point' | 'walki' | 'dance' | 'tchali_tchali' | 'once_beat' | 'best_beaten' | 'other';
  archive_reason?: string;
  original_id: number;
  
  fighter?: Fighter;
  region?: Region;
}

export interface ArchiveFighterAchievementFilters extends BaseFilters {
  fighter_id?: number;
  region_id?: number;
  edition_id?: number;
  year?: number;
  position?: string;
  archive_reason?: string;
  date_from?: string;
  date_to?: string;
  with_fighter?: boolean;
  with_region?: boolean;
  with_edition?: boolean;
}



export interface MessageFilters extends BaseFilters {
  message_type?: string;
  entity_type?: string;
  entity_id?: number;
  author_id?: number;
  recipient_id?: number;
  is_read?: boolean;
  is_active?: boolean;
  is_deleted?: boolean;
  with_author?: boolean;
  with_recipient?: boolean;
  with_parent?: boolean;
  parent_message_id?: number;
}

export interface MobileMessageFilters {
  authId?: string;
  entityType?: 'article' | 'fighter' | 'match' | 'competition';
  entityId?: number;
  page?: number;
  limit?: number;
}

export type ArticleType = 'news' | 'event' | 'announcement' | 'highlight' | 'interview' | 'analyse';

export interface ArticleFilters extends BaseFilters {
  author_id?: number;
  status?: 'draft' | 'published' | 'archived';
  type?: ArticleType;
  language?: 'fr' | 'ha' | 'en';
  with_author?: boolean;
  with_media?: boolean;
  with_messages?: boolean;
  with_interactions?: boolean;
}

export interface MediaFilters extends BaseFilters {
  file_type?: 'image' | 'video' | 'document' | 'audio';
  entity_type?: string;
  entity_id?: number;
  uploader_id?: number;
  is_featured?: boolean;
  with_uploader?: boolean;
}

export interface TeamMemberFilters extends BaseFilters {
  is_active?: boolean | string | "all";
  is_lead?: boolean | string | "all";
  role?: string;
  department?: string;
  with_achievements?: boolean;
}

export interface MediaFilters {
  uploader_id?: number;
  entity_type?: string;
  entity_id?: number;
  is_featured?: boolean;
  with_uploader?: boolean;
}

export interface VideoFilters extends BaseFilters {
  type?: 'youtube' | 'facebook' | 'tiktok' | 'rtmp' | 'upload' | 'vimeo';
  category?: 'match' | 'interview' | 'highlights' | 'training' | 'documentary' | 'ceremony';
  is_live?: boolean;
  is_featured?: boolean;
  with_duration?: boolean;
}

export interface InteractionFilters extends BaseFilters {
  user_id?: number;
  entity_type?: string;
  entity_id?: number;
  interaction_type?: string;
  with_user?: boolean;
}

// types/index.ts - Ajouter ces types
export interface StatsFilters {
  entity?: string;
  statId?: string;
  date_from?: string;
  date_to?: string;
  region_id?: number;
  edition_id?: number;
  competition_id?: number;
  year?: number;
  group_by?: 'day' | 'week' | 'month' | 'year' | 'region' | 'status';
  limit?: number;
}

export interface StatsResponse {
  entity: string;
  statId?: string;
  period?: {
    date_from?: string;
    date_to?: string;
  };
  data: any;
  metadata?: {
    total: number;
    average?: number;
    min?: number;
    max?: number;
    grouped_by?: string;
  };
}

export interface GlobalStats {
  summary: {
    total_fighters: number;
    total_regions: number;
    total_coaches: number;
    total_referees: number;
    total_competitions: number;
    total_matches: number;
    total_transfers: number;
    total_users: number;
  };
  recent_activity: {
    new_fighters: number;
    new_matches: number;
    new_transfers: number;
    active_competitions: number;
  };
  regions_stats: {
    most_fighters: { region_id: number; region_name: string; count: number }[];
    most_champions: { region_id: number; region_name: string; count: number }[];
  };
}

// App Settings
export interface AppSetting extends BaseEntity {
  setting_key: string;
  setting_value: string | number | boolean | any;
  setting_type: 'string' | 'number' | 'boolean' | 'json' | 'array';
  category: string;
  description?: string;
  is_public: boolean;
  is_editable: boolean;
}

export interface AppSettingFilters extends BaseFilters {
  category?: string;
  is_public?: boolean;
  is_editable?: boolean;
}

// Types pour les valeurs des settings avec typage fort
export interface AppSettings {
  // Existant en DB
  sub_group_default_period: string;
  latest_app_version: string;
  points_per_draw: number;
  points_per_win: number;
  is_under_maintenance: boolean;
  is_update_required: boolean;
  test_mode: boolean;
  test_message: string;

  // Nouveaux (alignés code/DB)
  send_match_push: boolean;
  app_update_url: string;

  // Index signature pour les clés dynamiques
  [key: string]: any;
}


// =============================================
// GESTION DES PUBLICITÉS / ADVERTISEMENT TYPES
// =============================================

export type AdvertisementMediaType = 'image' | 'video' | 'html';
export type AdvertisementPosition =
  | 'header'
  | 'sidebar'
  | 'footer'
  | 'in_content'
  | 'popup'
  | 'banner_top'
  | 'banner_bottom'
  | 'mobile_sticky';

export interface Advertisement extends BaseEntity {
  title: string;
  description?: string;
  media?: string; // file path or html snippet
  media_type: AdvertisementMediaType;
  price: number;
  link_url?: string;
  cta_text?: string;
  position: AdvertisementPosition;
  priority: number;
  start_date?: string;
  end_date?: string;
  is_active: boolean;
  click_count: number;
  impression_count: number;
  target_audience?: string;
  advertiser_name?: string;
  advertiser_contact?: string;
}

export interface AdvertisementFilters extends BaseFilters {
  position?: AdvertisementPosition;
  media_type?: AdvertisementMediaType;
  is_active?: boolean;
  start_date_from?: string;
  start_date_to?: string;
  end_date_from?: string;
  end_date_to?: string;
  advertiser_name?: string;
  target_audience?: string;
  with_clicks?: boolean; // include click_count & impression_count
}

export interface AdvertisementStats {
  totalAds: number;
  activeAds: number;
  totalClicks: number;
  totalImpressions: number;
  avgCTR: number; // click-through rate
  byPosition: Record<AdvertisementPosition, { impressions: number; clicks: number }>;
  byMediaType: Record<AdvertisementMediaType, { impressions: number; clicks: number }>;
}


// types/index.ts - Ajouter ces types

export interface User extends BaseEntity {
  auth_id: string;
  fcm_token?: string;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'editor' | 'user' | 'moderator' | 'fighter_manager';
  first_name?: string;
  last_name?: string;
  profile_picture?: string;
  bio?: string;
  phone_number?: string;
  country?: string;
  is_active: boolean;
  is_verified: boolean;
  last_login?: string;
  
  // Relations
  permissions?: string[];
  interactions?: Interaction[];
  messages?: Message[];
}

export interface UserFilters extends BaseFilters {
  role?: string;
  is_active?: boolean;
  is_verified?: boolean;
  country?: string;
  date_from?: string;
  date_to?: string;
  with_profile?: boolean;
  with_permissions?: boolean;
  with_interactions?: Boolean;
  with_messages?: Boolean;
}

export interface CreateUserData {
  auth_id: string;
  username: string;
  email: string;
  password_hash: string;
  role?: string;
  first_name?: string;
  last_name?: string;
  profile_picture?: string;
  bio?: string;
  phone_number?: string;
  country?: string;
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  role?: string;
  first_name?: string;
  last_name?: string;
  profile_picture?: string;
  bio?: string;
  phone_number?: string;
  country?: string;
  is_active?: boolean;
  is_verified?: boolean;
}
// types/index.ts – User-centric statistics types

// 1. Global user counters
export interface UserGlobalStats {
  totalUsers: number;
  totalActive: number;
  totalVerified: number;
  totalByRole: Record<User['role'], number>;
}

// 2. Daily / monthly registration trend
export interface UserRegistrationTrend {
  date: string; // YYYY-MM-DD
  newUsers: number;
  cumulative: number;
}

// 3. User activity snapshot
export interface UserActivityStats {
  lastDayActive: number;
  last7DaysActive: number;
  last30DaysActive: number;
  neverLoggedIn: number;
}

// 4. Country distribution
export interface UserCountryStats {
  country: string;
  userCount: number;
  percentage: number;
}

// 5. Content produced by users
export interface UserContentStats {
  totalArticles: number;
  totalMedia: number;
  totalVideos: number;
  totalMessages: number;
}

// 6. Interaction breakdown
export interface UserInteractionStats {
  totalLikes: number;
  totalViews: number;
  totalShares: number;
  totalBookmarks: number;
  totalFollows: number;
}

// 7. Notification funnel
export interface UserNotificationStats {
  totalSent: number;
  totalRead: number;
  readRate: number; // 0-100
  byType: Record<Notification['notification_type'], { sent: number; read: number }>;
}

// 8. Transfer approvals (fighter_manager activity)
export interface UserTransferStats {
  totalTransfersApproved: number;
  totalTransfersRejected: number;
  totalPending: number;
}

// 9. Role-specific KPIs
export interface RoleKPI {
  role: User['role'];
  userCount: number;
  avgContentPerUser: number;
  avgInteractionsPerUser: number;
}

// 10. Top contributors
export interface TopUserContributor {
  user: User;
  articlesCount: number;
  mediaCount: number;
  interactionsCount: number;
}

// 11. Filters dedicated to user stats
export interface UserStatsFilters {
  dateFrom?: string;
  dateTo?: string;
  role?: User['role'];
  country?: string;
  groupBy?: 'day' | 'week' | 'month' | 'year' | 'role' | 'country';
}

// 12. Wrapper for API response
export interface UserStatsResponse {
  global: UserGlobalStats;
  registrationTrend: UserRegistrationTrend[];
  activity: UserActivityStats;
  countries: UserCountryStats[];
  content: UserContentStats;
  interactions: UserInteractionStats;
  notifications: UserNotificationStats;
  transfers: UserTransferStats;
  roleKPIs: RoleKPI[];
  topContributors: TopUserContributor[];
  generatedAt: string;
}

