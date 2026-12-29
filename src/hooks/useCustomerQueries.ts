import {useQuery} from "@tanstack/react-query";
import {useSaveMutation} from "@/hooks/useSaveMutation";
import {customersApi, projectsApi, ratesApi, termsApi} from "@/lib/api";
import type {
  BillingCheck,
  CommercialTerms,
  CustomerContactInput,
  CustomerDetail,
  Rate,
  RateOwner,
  RateSuggestion,
} from "@/lib/customers";
import type {WorkerSummary} from "@/lib/workers";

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

// ─── Tarifas ───────────────────────────────────────────────
export function useRates(owner: RateOwner) {
  return useQuery<Rate[]>({
    queryKey: ["rates", owner],
    queryFn: () => ratesApi.getAll(owner),
  });
}

export function useCreateRate() {
  return useSaveMutation((data: unknown) => ratesApi.create(data), "rates");
}

export function useUpdateRate() {
  return useSaveMutation(
    ({id, data}: {id: string; data: unknown}) => ratesApi.update(id, data),
    "rates",
  );
}

export function useChangeRatePrice() {
  return useSaveMutation(
    ({id, ...data}: {id: string; price: number; validFrom: string}) =>
      ratesApi.changePrice(id, data),
    "rates",
  );
}

export interface RateItem {
  materialId: string | null;
  serviceId: string | null;
  unitType: string;
}

/** Precios sugeridos para una obra, en el mismo orden que `items`. */
export function useRateSuggestions(projectId: string, date: string | null, items: RateItem[]) {
  return useQuery<RateSuggestion[]>({
    queryKey: ["rates", "suggest", projectId, date, items],
    queryFn: () => ratesApi.suggest({projectId, date, items}),
    enabled: Boolean(projectId) && items.length > 0,
  });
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

export interface ProjectLabor {
  hours: number;
  billableHours: number;
  cost: number;
  unpricedHours: number;
  workers: {
    worker: WorkerSummary;
    parts: number;
    hours: number;
    billableHours: number;
    cost: number;
    unpricedHours: number;
  }[];
}

export function useProjectLabor(projectId: string) {
  return useQuery<ProjectLabor>({
    queryKey: ["project-labor", projectId],
    queryFn: () => projectsApi.getLabor(projectId),
  });
}
