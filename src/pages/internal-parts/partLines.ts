import {parseAmount} from "@/lib/amounts";

export type PartType = "MAQUINARIA" | "CAMIONES";
export type PartMeasure = "VIAJES" | "HORAS";

/** Común a las líneas de los dos tipos. */
type LineBase = {
  /** `""` = la obra del parte. */
  projectId: string;
  /** Horas trabajadas en la línea. */
  totalHours: string;
  /** `""` = las mismas que las trabajadas. */
  billableHours: string;
};

export type TruckLine = LineBase & {
  loadText: string;
  unloadText: string;
  amount: string;
  measure: PartMeasure;
};

export type MachineLine = LineBase & {
  startTime: string;
  endTime: string;
  workDescription: string;
};

export const TYPE_OPTIONS = [
  {value: "MAQUINARIA", label: "Maquinaria"},
  {value: "CAMIONES", label: "Camiones"},
];

export const MEASURE_OPTIONS = [
  {value: "VIAJES", label: "Viajes"},
  {value: "HORAS", label: "Horas"},
];

export const TYPE_LABEL: Record<PartType, string> = {
  MAQUINARIA: "Maquinaria",
  CAMIONES: "Camiones",
};

export const MEASURE_LABEL: Record<PartMeasure, string> = {
  VIAJES: "Viajes",
  HORAS: "Horas",
};

const EMPTY_BASE: LineBase = {projectId: "", totalHours: "", billableHours: ""};

export const EMPTY_TRUCK_LINE: TruckLine = {
  ...EMPTY_BASE,
  loadText: "",
  unloadText: "",
  amount: "",
  measure: "VIAJES",
};

export const EMPTY_MACHINE_LINE: MachineLine = {
  ...EMPTY_BASE,
  startTime: "",
  endTime: "",
  workDescription: "",
};

const roundHours = (hours: number) => Math.round(hours * 1000) / 1000;

/** Horas entre dos `HH:MM`; si la de fin es anterior, el trabajo pasa de medianoche. */
export function hoursBetween(startTime: string, endTime: string) {
  if (!startTime || !endTime) return null;
  const minutes = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour * 60 + minute;
  };
  const difference = minutes(endTime) - minutes(startTime);
  return roundHours((difference < 0 ? difference + 24 * 60 : difference) / 60);
}

/** Las líneas de camión medidas en horas ya las llevan en su total. */
export function workedHours(line: MachineLine | TruckLine) {
  const isMeasuredInHours = "measure" in line && line.measure === "HORAS";
  return parseAmount(isMeasuredInHours ? line.amount : line.totalHours);
}

/** Suma por obra, con `defaultProjectId` para las líneas que no indican otra. */
export function hoursByProject(lines: (MachineLine | TruckLine)[], defaultProjectId: string) {
  const result = new Map<string, {worked: number; billable: number}>();
  for (const line of lines) {
    const projectId = line.projectId || defaultProjectId;
    const worked = workedHours(line) ?? 0;
    const current = result.get(projectId) ?? {worked: 0, billable: 0};
    result.set(projectId, {
      worked: roundHours(current.worked + worked),
      billable: roundHours(current.billable + (parseAmount(line.billableHours) ?? worked)),
    });
  }
  return result;
}

export {formatHours, formatQuantity, parseAmount} from "@/lib/amounts";
