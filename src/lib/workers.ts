import {formatEuros, formatHours} from "@/lib/amounts";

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

export type AbsenceType = "VACACIONES" | "PERMISO" | "AUSENCIA" | "BAJA";

export const ABSENCE_LABEL: Record<AbsenceType, string> = {
  VACACIONES: "Vacaciones",
  PERMISO: "Permiso",
  AUSENCIA: "Ausencia",
  BAJA: "Baja",
};

export const ABSENCE_OPTIONS = (Object.keys(ABSENCE_LABEL) as AbsenceType[]).map((value) => ({
  value,
  label: ABSENCE_LABEL[value],
}));

export interface WorkerAbsence {
  id: string;
  type: AbsenceType;
  startDate: string;
  endDate: string | null;
  days: number;
  notes: string | null;
}

export interface WorkerYear {
  year: number;
  vacation: {
    allowance: number | null;
    enjoyed: number;
    planned: number;
    pending: number | null;
  };
  absences: WorkerAbsence[];
  workedDays: {date: string; hours: number}[];
}

export interface HoursRow {
  worked: number;
  billable: number;
  parts: number;
}

export interface ProjectRef {
  id: string;
  name: string;
  customer: {id: string; name: string};
}

export interface WorkerHistory {
  total: HoursRow;
  byProject: (HoursRow & {project: ProjectRef | null})[];
  byDay: (HoursRow & {period: string})[];
  byMonth: (HoursRow & {period: string})[];
  byYear: (HoursRow & {period: string})[];
  vehicles: {
    vehicleId: string | null;
    label: string;
    parts: number;
    notes: number;
    lastDate: string;
  }[];
  parts: {
    id: string;
    number: string | null;
    date: string;
    type: "MAQUINARIA" | "CAMIONES";
    projects: string[];
    worked: number;
    billable: number;
    hasHours: boolean;
  }[];
}

export interface WorkerCost {
  id: string;
  validFrom: string;
  grossSalary: number;
  employerSocialSecurity: number;
  otherCosts: number;
  notes: string | null;
}

export interface WorkerLabor {
  year: number;
  cost: number;
  hours: number;
  costPerHour: number | null;
  months: {
    month: string;
    cost: number | null;
    hours: number;
    costPerHour: number | null;
    inProgress: boolean;
  }[];
  projects: {
    project: ProjectRef | null;
    hours: number;
    cost: number;
    unpricedHours: number;
  }[];
}

/** Coste de personal: sin coste registrado no se enseña 0 €, que parecería gratis. */
export function laborCost({cost, unpricedHours}: {cost: number; unpricedHours: number}) {
  if (unpricedHours <= 0) return formatEuros(cost);
  if (cost === 0) return "Sin registrar";
  return `${formatEuros(cost)} (faltan ${formatHours(unpricedHours)} sin coste)`;
}
