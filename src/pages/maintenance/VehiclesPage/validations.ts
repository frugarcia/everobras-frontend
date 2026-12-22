import { z } from "zod";

export const vehicleSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio"),
  // La maquinaria no tiene matrícula.
  plate: z.string().max(20, "La matrícula es demasiado larga"),
  brand: z.string().max(100),
  model: z.string().max(100),
  year: z.string().refine((value) => {
    if (value === "") return true;
    const year = Number(value);
    return /^\d{4}$/.test(value) && year >= 1900 && year <= 2100;
  }, "El año no es válido"),
  type: z.string().max(100),
  chassisNumber: z.string().max(100),
  meterUnit: z.enum(["HORAS", "KM"]),
});

export type VehicleFormValues = z.infer<typeof vehicleSchema>;

export const maintenanceSchema = z.object({
  date: z.string().min(1, "La fecha es obligatoria"),
  reading: z
    .string()
    .refine(
      (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0),
      "La lectura no es válida",
    ),
  performedBy: z.string().max(200),
  notes: z.string().max(2000),
});

export type MaintenanceFormValues = z.infer<typeof maintenanceSchema>;
