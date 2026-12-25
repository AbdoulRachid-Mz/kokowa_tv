import {
  Activity, Award, BarChart3, Bell, Calendar, CalendarDays, Database, FileImage, Flag, Globe,
  Layers, Megaphone, MessageSquare, Newspaper, Radio, Repeat, Settings, Shield, Swords, Trophy,
  UserCog, Users, UsersRound, Video, type LucideIcon,
} from "lucide-react";
import { isUnder } from "./config";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  description?: string;
  /** Page réservée aux administrateurs : le serveur la refuse aux autres rôles */
  adminOnly?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Menu du site public (en-tête, menu mobile et pied de page). */
export const siteNavigation: NavItem[] = [
  { title: "Combats", url: "/matches", icon: Swords },
  { title: "Compétitions", url: "/competitions", icon: Trophy },
  { title: "Éditions", url: "/editions", icon: CalendarDays },
  { title: "Lutteurs", url: "/fighters", icon: Users },
  { title: "Régions", url: "/regions", icon: Globe },
  { title: "Actualités", url: "/articles", icon: Newspaper },
];

export const legalNavigation = [
  { title: "Présentation", url: "/presentation" },
  { title: "Confidentialité", url: "/privacy" },
  { title: "Conditions d'utilisation", url: "/terms" },
  { title: "Supprimer mon compte", url: "/suppression-compte" },
];

/** Menu de l'administration. */
export const adminNavigation: NavGroup[] = [
  {
    title: "Vue d'ensemble",
    items: [
      { title: "Tableau de bord", url: "/ad", icon: BarChart3, description: "Vue d'ensemble générale" },
      { title: "Temps réel", url: "/ad/realtime", icon: Radio, description: "Surveillance des combats en direct" },
      { title: "Utilisation de l'app", url: "/ad/analytics", icon: Activity, description: "Utilisateurs actifs de l'app mobile" },
    ],
  },
  {
    title: "Compétitions",
    items: [
      { title: "Compétitions", url: "/ad/competitions", icon: Trophy, description: "Gérer les compétitions" },
      { title: "Éditions", url: "/ad/editions", icon: Calendar, description: "Éditions et saisons" },
      { title: "Phases", url: "/ad/phases", icon: Layers, description: "Phases des éditions" },
      { title: "Groupes", url: "/ad/phase-groups", icon: UsersRound, description: "Groupes des phases" },
      { title: "Rencontres", url: "/ad/sub-groups", icon: CalendarDays, description: "Rencontres entre régions" },
      { title: "Combats", url: "/ad/matches", icon: Swords, description: "Combats et résultats" },
    ],
  },
  {
    title: "Personnes et régions",
    items: [
      { title: "Lutteurs", url: "/ad/fighters", icon: Users, description: "Gestion des lutteurs" },
      { title: "Palmarès", url: "/ad/achievements", icon: Award, description: "Titres et distinctions" },
      { title: "Transferts", url: "/ad/transfers", icon: Repeat, description: "Transferts entre régions" },
      { title: "Coachs", url: "/ad/coaches", icon: UserCog, description: "Coachs par région" },
      { title: "Arbitres", url: "/ad/referees", icon: Shield, description: "Gestion des arbitres" },
      { title: "Régions", url: "/ad/regions", icon: Globe, description: "Gestion des régions" },
    ],
  },
  {
    title: "Contenu",
    items: [
      { title: "Articles", url: "/ad/articles", icon: Newspaper, description: "Actualités et articles" },
      { title: "Médias", url: "/ad/media", icon: FileImage, description: "Photos et fichiers" },
      { title: "Vidéos", url: "/ad/videos", icon: Video, description: "Vidéos et diffusions" },
      { title: "Publicités", url: "/ad/advertisements", icon: Megaphone, description: "Gestion des publicités" },
    ],
  },
  {
    title: "Communication",
    items: [
      { title: "Messages", url: "/ad/messages", icon: MessageSquare, description: "Messagerie et commentaires" },
      { title: "Signalements", url: "/ad/messages/reports", icon: Flag, description: "Commentaires signalés depuis l'app" },
      { title: "Notifications", url: "/ad/notifications", icon: Bell, description: "Alertes et notifications" },
    ],
  },
  {
    title: "Système",
    items: [
      { title: "Équipe", url: "/ad/teams", icon: Users, description: "Équipe Kokowa TV" },
      { title: "Utilisateurs", url: "/ad/users", icon: UserCog, description: "Comptes et rôles", adminOnly: true },
      { title: "Base de données", url: "/ad/database", icon: Database, description: "Surveillance de la base", adminOnly: true },
      { title: "Paramètres", url: "/ad/settings", icon: Settings, description: "Configuration du système" },
    ],
  },
];

/**
 * Entrée de menu de la page affichée : l'adresse la plus précise gagne, pour que
 * « Signalements » n'allume pas aussi « Messages ». `/ad` ne vaut que pour lui-même.
 */
export function findActiveItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items
    .filter((item) => (item.url === "/ad" ? pathname === "/ad" : isUnder(pathname, item.url)))
    .sort((a, b) => b.url.length - a.url.length)[0];
}
