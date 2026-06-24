export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function fmtDay(d: Date) {
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
export function fmtMonth(d: Date) {
  return d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
}

export const CHART_COLORS = [
  "#a855f7", // violet
  "#22d3ee", // cyan
  "#f472b6", // pink
  "#facc15", // yellow
  "#34d399", // green
  "#fb7185", // rose
  "#60a5fa", // blue
  "#fbbf24", // amber
  "#c084fc",
  "#2dd4bf",
];

export const NEON_GRADIENT = ["#a855f7", "#ec4899"];
