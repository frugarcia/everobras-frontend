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

/** Igual, para las descargas: con `responseType: "blob"` el JSON del error llega sin leer. */
export async function getBlobErrorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error) || !(error.response?.data instanceof Blob)) {
    return getErrorMessage(error, fallback);
  }
  try {
    const body = JSON.parse(await error.response.data.text()) as {error?: unknown};
    return typeof body.error === "string" && body.error ? body.error : fallback;
  } catch {
    return fallback;
  }
}
