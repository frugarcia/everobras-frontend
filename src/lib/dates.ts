/** Fecha local de hoy en formato `YYYY-MM-DD`, el de los `<input type="date">`. */
export function todayISO(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Las fechas de calendario llegan a medianoche UTC: se leen del texto, sin zona horaria. */
export function formatDay(value: string | null | undefined) {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

export const toDateInput = (value: string | null | undefined) => value?.slice(0, 10) ?? "";

const monthFormat = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** `2026-11` → `Noviembre de 2026` */
export function formatMonth(value: string) {
  const text = monthFormat.format(new Date(`${value.slice(0, 7)}-01T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-ES", {dateStyle: "short", timeStyle: "short"});

/** "12/01/26, 9:30 · Nombre" para los datos de auditoría. */
export const formatAudit = (value: string, user?: {name: string} | null) =>
  formatDateTime(value) + (user ? ` · ${user.name}` : "");
