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
