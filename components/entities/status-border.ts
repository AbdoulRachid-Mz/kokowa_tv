const BORDERS: Record<string, string> = {
  success: "border-l-4 border-l-green-500",
  warning: "border-l-4 border-l-yellow-500",
  error: "border-l-4 border-l-red-500",
  info: "border-l-4 border-l-blue-500",
  default: "border-l-4 border-l-gray-300",
};

/** Bord gauche d'une carte. Pour une couleur « #… », la carte pose elle-même `borderLeftColor`. */
export const getStatusBorder = (status?: string, fallback = "") =>
  (status && BORDERS[status]) || (status?.startsWith("#") ? "border-l-4" : fallback);
