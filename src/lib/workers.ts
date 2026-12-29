export type Workday = "COMPLETA" | "PARCIAL";

export interface CatalogOption {
  id: string;
  name: string;
}

export type CatalogKind = "WORKER_FUNCTION" | "WORKER_CATEGORY" | "CONTRACT_TYPE";

/** Lo que ve cualquier usuario; el resto de la ficha solo llega a los administradores. */
export interface WorkerSummary {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  active: boolean;
}

export interface Worker extends WorkerSummary {
  dni: string;
  email: string | null;
  phone: string | null;
  categoryId: string | null;
  category: CatalogOption | null;
  functions: CatalogOption[];
  contractTypeId: string | null;
  contractType: CatalogOption | null;
  workday: Workday | null;
  hireDate: string | null;
  terminationDate: string | null;
  notes: string | null;
}

export interface WorkerDetail extends Worker {
  statusEvents: {
    id: string;
    active: boolean;
    date: string;
    createdBy: {name: string} | null;
  }[];
  createdAt: string;
  updatedAt: string;
  createdBy: {name: string} | null;
  updatedBy: {name: string} | null;
}

export interface WorkerInput {
  firstName: string;
  lastName: string;
  dni: string;
  email: string | null;
  phone: string | null;
  categoryId: string | null;
  functionIds: string[];
  contractTypeId: string | null;
  workday: Workday | null;
  hireDate: string | null;
  notes: string | null;
}

export const WORKDAY_LABEL: Record<Workday, string> = {
  COMPLETA: "Completa",
  PARCIAL: "Parcial",
};

export const WORKDAY_OPTIONS = (Object.keys(WORKDAY_LABEL) as Workday[]).map((value) => ({
  value,
  label: WORKDAY_LABEL[value],
}));

export const workerName = (worker: {firstName: string; lastName: string}) =>
  `${worker.firstName} ${worker.lastName}`.trim();

/**
 * Opciones para elegir operario en un registro: solo activos, más el que ya
 * estuviera puesto (al editar un parte antiguo puede ser uno de baja).
 */
export function workerOptions(workers: WorkerSummary[], currentId: string) {
  return workers
    .filter((worker) => worker.active || worker.id === currentId)
    .map((worker) => ({
      value: worker.id,
      label: `${workerName(worker)} (${worker.code})${worker.active ? "" : " · inactivo"}`,
    }));
}
