import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {useSaveMutation} from "@/hooks/useSaveMutation";
import {catalogApi, workersApi} from "@/lib/api";
import type {
  CatalogKind,
  CatalogOption,
  WorkerCost,
  WorkerDetail,
  WorkerHistory,
  WorkerLabor,
  WorkerYear,
} from "@/lib/workers";

/** Prefijo de todo lo que se calcula a partir de los partes internos. */
const WORK = "worker-work";

export function useWorker(id: string) {
  return useQuery<WorkerDetail>({
    queryKey: ["workers", id],
    queryFn: () => workersApi.getById(id),
    enabled: !!id,
  });
}

export function useSetWorkerStatus() {
  return useSaveMutation(
    ({id, ...data}: {id: string; active: boolean; date: string}) =>
      workersApi.setStatus(id, data),
    "workers",
    "document-alerts",
    WORK,
  );
}

// ─── Listas ampliables ─────────────────────────────────────
export function useCatalog(kind: CatalogKind) {
  return useQuery<(CatalogOption & {uses: number})[]>({
    queryKey: ["catalog", kind],
    queryFn: () => catalogApi.getAll(kind),
  });
}

export function useSaveCatalogOption(kind: CatalogKind) {
  return useSaveMutation(
    ({id, name}: {id?: string; name: string}): Promise<CatalogOption> =>
      id ? catalogApi.update(id, name) : catalogApi.create({kind, name}),
    "catalog",
    "workers",
  );
}

export function useDeleteCatalogOption() {
  return useSaveMutation((id: string) => catalogApi.delete(id), "catalog");
}

// ─── Historial de trabajo ──────────────────────────────────
export function useWorkerHistory(
  id: string,
  filters: {from?: string; to?: string; projectId?: string},
) {
  return useQuery<WorkerHistory>({
    queryKey: [WORK, id, "history", filters],
    queryFn: () => workersApi.getHistory(id, filters),
    placeholderData: keepPreviousData,
  });
}

// ─── Vacaciones y ausencias ────────────────────────────────
export function useWorkerYear(id: string, year: number) {
  return useQuery<WorkerYear>({
    queryKey: [WORK, id, "year", year],
    queryFn: () => workersApi.getYear(id, year),
    placeholderData: keepPreviousData,
  });
}

export function useSetVacationAllowance(workerId: string) {
  return useSaveMutation(
    (data: {year: number; days: number}) => workersApi.setAllowance(workerId, data),
    WORK,
  );
}

export function useSaveAbsence(workerId: string) {
  return useSaveMutation(
    ({id, data}: {id?: string; data: unknown}) =>
      id
        ? workersApi.updateAbsence(workerId, id, data)
        : workersApi.createAbsence(workerId, data),
    WORK,
  );
}

export function useDeleteAbsence(workerId: string) {
  return useSaveMutation((id: string) => workersApi.deleteAbsence(workerId, id), WORK);
}

// ─── Costes laborales ──────────────────────────────────────
export function useWorkerCosts(id: string) {
  return useQuery<WorkerCost[]>({
    queryKey: [WORK, id, "costs"],
    queryFn: () => workersApi.getCosts(id),
  });
}

export function useWorkerLabor(id: string, year: number) {
  return useQuery<WorkerLabor>({
    queryKey: [WORK, id, "labor", year],
    queryFn: () => workersApi.getLabor(id, year),
    placeholderData: keepPreviousData,
  });
}

export function useSaveWorkerCost(workerId: string) {
  return useSaveMutation(
    ({id, data}: {id?: string; data: unknown}) =>
      id ? workersApi.updateCost(workerId, id, data) : workersApi.createCost(workerId, data),
    WORK,
    "project-labor",
  );
}

export function useDeleteWorkerCost(workerId: string) {
  return useSaveMutation(
    (id: string) => workersApi.deleteCost(workerId, id),
    WORK,
    "project-labor",
  );
}
