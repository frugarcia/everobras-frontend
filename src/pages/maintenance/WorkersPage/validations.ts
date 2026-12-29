import {z} from "zod";
import {isValidDniNie, normalizeTaxId} from "@/lib/tax-id";

/** `currentDni`: las fichas antiguas pueden tener un DNI mal escrito; solo se exige al cambiarlo. */
export const workerSchema = (currentDni = "") =>
  z.object({
    firstName: z.string().trim().min(1, "El nombre es obligatorio"),
    lastName: z.string().trim().min(1, "Los apellidos son obligatorios"),
    dni: z
      .string()
      .trim()
      .min(1, "El DNI/NIE es obligatorio")
      .refine(
        (value) => value === currentDni || isValidDniNie(normalizeTaxId(value)),
        "No es válido: revisa los números y la letra",
      ),
    email: z.union([z.literal(""), z.string().trim().email("El email no es válido")]),
    phone: z.string(),
    categoryId: z.string(),
    functionIds: z.array(z.string()),
    contractTypeId: z.string(),
    workday: z.string(),
    hireDate: z.string(),
    notes: z.string(),
  });
