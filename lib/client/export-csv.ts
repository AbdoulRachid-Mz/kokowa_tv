// lib/client/export-csv.ts
// Export d'une liste en CSV, lisible directement dans Excel en français.

type Row = Record<string, unknown>;

/** Texte d'une relation ({ first_name, last_name }, { name }, { title }…). */
function relationLabel(value: Row): string {
  const fullName = [value.first_name, value.last_name].filter(Boolean).join(" ");
  if (fullName) return fullName;
  for (const key of ["name", "title", "username", "theme"]) {
    if (value[key]) return String(value[key]);
  }
  return value.edition_number ? `Édition ${value.edition_number}` : "";
}

function toCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(toCell).filter(Boolean).join(", ");
  if (typeof value === "object") return relationLabel(value as Row);
  return String(value);
}

function escapeCell(value: unknown): string {
  let text = toCell(value);
  // Un tableur exécuterait un texte commençant par = + - @ comme une formule.
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const toCsv = (lines: unknown[][]) => lines.map((cells) => cells.map(escapeCell).join(";")).join("\r\n");

/** Télécharge des lignes déjà ordonnées. Le caractère BOM fait lire les accents correctement par Excel. */
export function downloadLines(name: string, lines: unknown[][]): void {
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(lines)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function downloadCsv(name: string, rows: Row[]): void {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  downloadLines(`${name}-${new Date().toISOString().slice(0, 10)}`, [
    columns,
    ...rows.map((row) => columns.map((column) => row[column])),
  ]);
}

/** Lit toutes les pages d'une liste (100 lignes par page) puis télécharge le fichier. */
export async function exportAllPages(
  name: string,
  loadPage: (page: number, limit: number) => Promise<{ data: unknown[]; pagination?: { totalPages?: number } }>,
): Promise<number> {
  const rows: Row[] = [];
  for (let page = 1, last = 1; page <= last && page <= 200; page++) {
    const result = await loadPage(page, 100);
    rows.push(...(result.data as Row[]));
    last = result.pagination?.totalPages ?? 1;
  }
  if (rows.length > 0) downloadCsv(name, rows);
  return rows.length;
}
