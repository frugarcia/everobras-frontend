/** Unidad del contador que se anota en la ficha de mantenimiento. */
export type MeterUnit = "HORAS" | "KM";

export interface Vehicle {
  id: string;
  name: string;
  /** La maquinaria no tiene matrícula. */
  plate: string | null;
  brand: string | null;
  model: string | null;
  year: number | null;
  type: string | null;
  chassisNumber: string | null;
  meterUnit: MeterUnit;
}

export type VehicleInput = Omit<Vehicle, "id">;

export const METER_UNIT_LABEL: Record<MeterUnit, string> = {
  HORAS: "Horas",
  KM: "Kilómetros",
};

export const METER_UNIT_OPTIONS = (Object.keys(METER_UNIT_LABEL) as MeterUnit[]).map(
  (value) => ({value, label: METER_UNIT_LABEL[value]}),
);

/** Nombre del vehículo con la matrícula entre paréntesis cuando la tiene. */
export function vehicleLabel(vehicle: {name: string; plate?: string | null}) {
  return vehicle.plate ? `${vehicle.name} (${vehicle.plate})` : vehicle.name;
}
