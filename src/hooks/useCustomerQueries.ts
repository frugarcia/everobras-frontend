import {useQuery} from "@tanstack/react-query";
import {useSaveMutation} from "@/hooks/useSaveMutation";
import {customersApi, projectsApi, termsApi} from "@/lib/api";
import type {
  BillingCheck,
  CommercialTerms,
  CustomerContactInput,
  CustomerDetail,
} from "@/lib/customers";

export function useCustomerDetail(id: string) {
  return useQuery<CustomerDetail>({
    queryKey: ["customers", id],
    queryFn: () => customersApi.getById(id),
    enabled: !!id,
  });
}

export function useSaveContact(customerId: string) {
  return useSaveMutation(
    ({id, data}: {id?: string; data: CustomerContactInput}) =>
      id
        ? customersApi.updateContact(customerId, id, data)
        : customersApi.createContact(customerId, data),
    "customers",
    "projects",
  );
}

export function useDeleteContact(customerId: string) {
  return useSaveMutation(
    (id: string) => customersApi.deleteContact(customerId, id),
    "customers",
    "projects",
  );
}

// ─── Condiciones comerciales ───────────────────────────────
/** `path`: `/customers/:id` o `/projects/:id`. */
export function useTerms(path: string, enabled = true) {
  return useQuery<CommercialTerms | null>({
    queryKey: ["terms", path],
    queryFn: () => termsApi.get(path),
    enabled,
  });
}

export function useSaveTerms(path: string) {
  return useSaveMutation(
    (data: CommercialTerms) => termsApi.save(path, data),
    "terms",
    "billing-check",
  );
}

// ─── Obras ─────────────────────────────────────────────────
export function useSetProjectContacts(projectId: string) {
  return useSaveMutation(
    (contactIds: string[]) => projectsApi.setContacts(projectId, contactIds),
    "projects",
    "customers",
  );
}

export function useBillingCheck(projectId: string) {
  return useQuery<BillingCheck>({
    queryKey: ["billing-check", projectId],
    queryFn: () => projectsApi.getBillingCheck(projectId),
    enabled: !!projectId,
    // Los datos del cliente pueden haberse completado en otra pestaña.
    staleTime: 0,
  });
}
