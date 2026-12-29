import {useQuery} from "@tanstack/react-query";
import {useSaveMutation} from "@/hooks/useSaveMutation";
import {documentsApi} from "@/lib/api";
import type {
  DocumentAlert,
  DocumentDelivery,
  DocumentGroup,
  DocumentOwner,
  DocumentScope,
  DocumentType,
} from "@/lib/documents";

type UploadFields = Record<string, string | null | undefined>;

const AFFECTED = ["documents", "document-alerts", "document-types"];

export function useDocuments(owner: DocumentOwner) {
  return useQuery<DocumentGroup[]>({
    queryKey: ["documents", owner],
    queryFn: () => documentsApi.getAll(owner),
  });
}

export function useDocumentAlerts(enabled = true) {
  return useQuery<DocumentAlert[]>({
    queryKey: ["document-alerts"],
    queryFn: () => documentsApi.getAlerts(),
    enabled,
  });
}

/** Con `documentId` añade una versión; sin él, crea el documento. */
export function useUploadDocument() {
  return useSaveMutation(
    ({documentId, fields, file}: {documentId?: string; fields: UploadFields; file: File}) =>
      documentId
        ? documentsApi.addVersion(documentId, fields, file)
        : documentsApi.create(fields, file),
    ...AFFECTED,
  );
}

export function useUpdateDocument() {
  return useSaveMutation(
    ({id, data}: {id: string; data: unknown}) => documentsApi.update(id, data),
    ...AFFECTED,
  );
}

export function useDeleteDocument() {
  return useSaveMutation((id: string) => documentsApi.delete(id), ...AFFECTED);
}

export function useSetNotApplicable() {
  return useSaveMutation(
    (data: DocumentOwner & {typeId: string; notApplicable: boolean}) =>
      documentsApi.setNotApplicable(data),
    ...AFFECTED,
  );
}

// ─── Tipos ─────────────────────────────────────────────────
export function useDocumentTypes(scope: DocumentScope) {
  return useQuery<(DocumentType & {uses: number})[]>({
    queryKey: ["document-types", scope],
    queryFn: () => documentsApi.getTypes(scope),
  });
}

export function useSaveDocumentType() {
  return useSaveMutation(
    ({id, data}: {id?: string; data: unknown}) =>
      id ? documentsApi.updateType(id, data) : documentsApi.createType(data),
    ...AFFECTED,
  );
}

export function useDeleteDocumentType() {
  return useSaveMutation((id: string) => documentsApi.deleteType(id), ...AFFECTED);
}

// ─── Entregas a obras ──────────────────────────────────────
export function useDeliveries(projectId: string) {
  return useQuery<DocumentDelivery[]>({
    queryKey: ["document-deliveries", projectId],
    queryFn: () => documentsApi.getDeliveries(projectId),
  });
}

export function useDeliverDocuments() {
  return useSaveMutation(
    (data: {
      projectId: string;
      documentIds: string[];
      deliveredAt: string;
      notes: string | null;
    }): Promise<{created: number; alreadyDelivered: number}> => documentsApi.deliver(data),
    "documents",
    "document-deliveries",
  );
}

export function useDeleteDelivery() {
  return useSaveMutation(
    (id: string) => documentsApi.deleteDelivery(id),
    "documents",
    "document-deliveries",
  );
}
