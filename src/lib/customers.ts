export type CustomerType =
  | "EMPRESA"
  | "AUTONOMO"
  | "PARTICULAR"
  | "UTE"
  | "ADMINISTRACION_PUBLICA"
  | "OTROS";

export const CUSTOMER_TYPE_LABEL: Record<CustomerType, string> = {
  EMPRESA: "Empresa",
  AUTONOMO: "Autónomo",
  PARTICULAR: "Particular",
  UTE: "UTE",
  ADMINISTRACION_PUBLICA: "Administración pública",
  OTROS: "Otros",
};

export const CUSTOMER_TYPE_OPTIONS = (
  Object.keys(CUSTOMER_TYPE_LABEL) as CustomerType[]
).map((value) => ({value, label: CUSTOMER_TYPE_LABEL[value]}));

export interface CustomerInput {
  type: CustomerType;
  name: string;
  commercialName: string | null;
  cif: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  province: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  notes: string | null;
}

export interface Customer extends CustomerInput {
  id: string;
  code: string;
  active: boolean;
  createdAt: string;
  projects: {id: string; name: string}[];
  /** Datos fiscales que faltan para facturar (vacío = completo). */
  missingBillingData: string[];
}

export interface CustomerContactInput {
  name: string;
  position: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  projectIds: string[];
}

export interface CustomerContact extends Omit<CustomerContactInput, "projectIds"> {
  id: string;
  projects?: {id: string; name: string}[];
}

export interface CustomerDetail extends Customer {
  contacts: (CustomerContact & {projects: {id: string; name: string}[]})[];
  updatedAt: string;
  createdBy: {name: string} | null;
  updatedBy: {name: string} | null;
}

/** Solo activos, más el que ya estuviera puesto. */
export function customerOptions(customers: Customer[], currentId: string) {
  return customers
    .filter((customer) => customer.active || customer.id === currentId)
    .map((customer) => ({
      value: customer.id,
      label: `${customer.name} (${customer.code})${customer.active ? "" : " · inactivo"}`,
    }));
}

export interface CommercialTerms {
  paymentMethod: string | null;
  paymentDays: number | null;
  fixedPaymentDay: number | null;
  billingFrequency: string | null;
  requiresProforma: boolean;
  requiresApproval: boolean;
  requiresOrderNumber: boolean;
  billingEmail: string | null;
  collectionEmail: string | null;
  retentionPercent: number | null;
  notes: string | null;
}

export interface BillingCheck {
  customerId: string;
  customerName: string;
  missingBillingData: string[];
  requiresOrderNumber: boolean;
  requiresApproval: boolean;
}

/** Dueño de unas condiciones o tarifas: un cliente, una obra o nadie (tarifa general). */
export type RateOwner = {customerId?: string; projectId?: string};

export interface Rate {
  id: string;
  material: {id: string; name: string} | null;
  service: {id: string; name: string} | null;
  unitType: string;
  description: string | null;
  price: number;
  validFrom: string;
  validTo: string | null;
  active: boolean;
  notes: string | null;
  createdBy: {name: string} | null;
}

export type RateLevel = "OBRA" | "CLIENTE" | "GENERAL";

export type RateSuggestion = {level: RateLevel; price: number} | null;

export const RATE_LEVEL_LABEL: Record<RateLevel, string> = {
  OBRA: "precio de la obra",
  CLIENTE: "tarifa del cliente",
  GENERAL: "tarifa general",
};

export const rateConcept = (rate: Pick<Rate, "service" | "material">) =>
  [rate.service?.name, rate.material?.name].filter(Boolean).join(" · ");

export type RateStatus = "VIGENTE" | "FUTURA" | "CERRADA" | "INACTIVA";

/** `today`: `YYYY-MM-DD`. El último día de validez todavía se aplica. */
export function rateStatus(rate: Rate, today: string): RateStatus {
  if (!rate.active) return "INACTIVA";
  if (rate.validFrom.slice(0, 10) > today) return "FUTURA";
  return rate.validTo && rate.validTo.slice(0, 10) < today ? "CERRADA" : "VIGENTE";
}
