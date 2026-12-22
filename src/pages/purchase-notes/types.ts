export interface PurchaseNoteLine {
  id: string;
  materialId: string | null;
  serviceId: string | null;
  material: {name: string} | null;
  service: {name: string} | null;
  unitType: string;
  quantity: number;
  price: number;
}

export interface SalesDeliveryNoteRef {
  id: string;
  number: string | null;
  date: string;
  project: {id: string; name: string; customer: {id: string; name: string}};
}

export interface PurchaseNoteRecord {
  id: string;
  number: string | null;
  date: string;
  attachmentKey: string | null;
  attachmentName: string | null;
  supplierId: string;
  supplier: {id: string; commercialName: string; legalName: string; cif: string};
  lines: PurchaseNoteLine[];
  salesDeliveryNote: SalesDeliveryNoteRef;
  createdAt: string;
  updatedAt: string;
  createdBy: {id: string; name: string} | null;
  updatedBy: {id: string; name: string} | null;
}
