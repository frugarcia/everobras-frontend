const threeDecimals = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export function formatQuantity(value: number) {
  return threeDecimals.format(value);
}

export function formatUnitPrice(value: number) {
  return `${formatQuantity(value)} €`;
}

const euros = new Intl.NumberFormat("es-ES", {style: "currency", currency: "EUR"});

export function formatEuros(value: number) {
  return euros.format(value);
}

const upToTwoDecimals = new Intl.NumberFormat("es-ES", {maximumFractionDigits: 2});

/** Horas, días…: sin ceros de relleno ("7,5"). */
export function formatNumber(value: number) {
  return upToTwoDecimals.format(value);
}

export function formatHours(value: number) {
  return `${formatNumber(value)} h`;
}

/**
 * Valor de un `<input type="number">` (o con coma decimal); `null` si no es un
 * número igual o mayor que cero.
 */
export function parseAmount(value: string) {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return amount;
}

/**
 * Número escrito a mano en un campo de texto, a la española: "1.800" son mil
 * ochocientos y "1.800,50" lleva decimales. `null` si no es válido.
 */
export function parseWrittenAmount(value: string) {
  const text = value.trim();
  const hasThousands = text.includes(",") || /^[1-9]\d{0,2}(\.\d{3})+$/.test(text);
  return parseAmount(hasThousands ? text.replace(/\./g, "") : text);
}

/** Para rellenar uno de esos campos con un valor ya guardado. */
export const writtenAmount = (value: number | null | undefined) =>
  value == null ? "" : String(value).replace(".", ",");
