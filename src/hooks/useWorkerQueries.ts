import {useQuery} from "@tanstack/react-query";
import {useSaveMutation} from "@/hooks/useSaveMutation";
import {catalogApi, workersApi} from "@/lib/api";
import type {
  CatalogKind,
  CatalogOption,
  WorkerDetail,
} from "@/lib/workers";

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
