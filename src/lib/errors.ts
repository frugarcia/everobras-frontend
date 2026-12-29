import axios from "axios";

/**
 * Extrae el mensaje de la API: `{error: "texto"}` o, si no pasa la validación
 * de zod, `{error: {issues: [{message}]}}`.
 */
export function getErrorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const body: unknown = error.response?.data?.error;
  if (typeof body === "string" && body) return body;
  const message = (body as {issues?: {message?: string}[]} | undefined)?.issues?.[0]?.message;
  return message || fallback;
}
