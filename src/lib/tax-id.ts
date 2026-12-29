/** Mismas reglas que `src/lib/tax-id.ts` del backend, que es quien decide. */
const DNI_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";
const CIF_LETTERS = "JABCDEFGHI";

export function normalizeTaxId(value: string) {
  return value.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

export function isValidDniNie(value: string) {
  const match = /^([XYZ]?)(\d{7,8})([A-Z])$/.exec(value);
  if (!match) return false;
  const [, prefix, digits, letter] = match;
  if (digits.length !== (prefix ? 7 : 8)) return false;
  const number = Number((prefix ? "XYZ".indexOf(prefix) : "") + digits);
  return DNI_LETTERS[number % 23] === letter;
}

function isValidCompanyNif(value: string) {
  const match = /^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/.exec(value);
  if (!match) return false;
  const [, type, digits, control] = match;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const digit = Number(digits[i]);
    if (i % 2 === 1) {
      sum += digit;
    } else {
      const doubled = digit * 2;
      sum += doubled > 9 ? doubled - 9 : doubled;
    }
  }
  const expected = (10 - (sum % 10)) % 10;
  if ("ABEH".includes(type)) return control === String(expected);
  if ("PQS".includes(type)) return control === CIF_LETTERS[expected];
  return control === String(expected) || control === CIF_LETTERS[expected];
}

function isValidSpecialNif(value: string) {
  const match = /^[KLM](\d{7})([A-Z])$/.exec(value);
  return match ? DNI_LETTERS[Number(match[1]) % 23] === match[2] : false;
}

export function isValidSpanishNif(value: string) {
  return isValidDniNie(value) || isValidCompanyNif(value) || isValidSpecialNif(value);
}

export function isSpain(country: string) {
  const name = country
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
  return name === "" || name === "espana";
}
