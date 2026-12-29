export type DocumentScope = "WORKER" | "CUSTOMER";
export type DocumentStatus = "VIGENTE" | "PROXIMO" | "CADUCADO" | "PENDIENTE" | "NO_APLICABLE";
export type DocumentSection = "CAE" | "LABORAL";
export type DocumentOwner = {workerId?: string; customerId?: string};

export const DOCUMENT_STATUS: Record<
  DocumentStatus,
  {label: string; variant: "success" | "warning" | "destructive" | "secondary" | "outline"}
> = {
  VIGENTE: {label: "Vigente", variant: "success"},
  PROXIMO: {label: "Próximo a caducar", variant: "warning"},
  CADUCADO: {label: "Caducado", variant: "destructive"},
  PENDIENTE: {label: "Pendiente", variant: "outline"},
  NO_APLICABLE: {label: "No aplicable", variant: "secondary"},
};

export interface DocumentType {
  id: string;
  scope: DocumentScope;
  name: string;
  cae: boolean;
  labor: boolean;
  required: boolean;
  warnDays: number[];
}

export interface DocumentVersion {
  id: string;
  number: number;
  fileKey: string;
  fileName: string;
  issueDate: string | null;
  signedDate: string | null;
  expiryDate: string | null;
  notes: string | null;
  createdAt: string;
  createdBy: {name: string} | null;
  deliveries: {id: string; deliveredAt: string; project: {id: string; name: string}}[];
}

export interface OwnerDocument {
  id: string;
  title: string | null;
  notes: string | null;
  notApplicable: boolean;
  status: DocumentStatus;
  daysLeft: number | null;
  versions: DocumentVersion[];
}

export interface DocumentGroup extends DocumentType {
  status: DocumentStatus | null;
  documents: OwnerDocument[];
}

type OwnerRef = {
  worker: {id: string; code: string; firstName: string; lastName: string} | null;
  customer: {id: string; code: string; name: string} | null;
};

export interface DocumentAlert extends OwnerRef {
  id: string;
  title: string | null;
  type: {id: string; name: string; cae: boolean};
  expiryDate: string | null;
  daysLeft: number | null;
  status: DocumentStatus;
}

export interface DocumentDelivery {
  id: string;
  deliveredAt: string;
  notes: string | null;
  createdBy: {name: string} | null;
  version: {
    id: string;
    number: number;
    fileName: string;
    expiryDate: string | null;
    document: OwnerRef & {id: string; title: string | null; type: {name: string}};
  };
}

export const ownerName = ({worker, customer}: OwnerRef) =>
  worker ? `${worker.firstName} ${worker.lastName}` : (customer?.name ?? "—");

export function daysLeftText(daysLeft: number | null) {
  if (daysLeft == null) return "";
  if (daysLeft === 0) return "caduca hoy";
  const days = `${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? "día" : "días"}`;
  return daysLeft < 0 ? `caducó hace ${days}` : `caduca en ${days}`;
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
