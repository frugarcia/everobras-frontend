import {z} from "zod";
import {isSpain, isValidSpanishNif, normalizeTaxId} from "@/lib/tax-id";

const optionalEmail = z.union([
  z.literal(""),
  z.string().trim().email("El email no es válido"),
]);

/** `currentCif`: las fichas antiguas pueden tener un NIF mal escrito; solo se exige al cambiarlo. */
export const customerSchema = (currentCif = "") =>
  z
    .object({
      type: z.string(),
      name: z.string().trim().min(1, "El nombre es obligatorio"),
      commercialName: z.string(),
      cif: z.string(),
      address: z.string(),
      postalCode: z.string(),
      city: z.string(),
      province: z.string(),
      country: z.string(),
      phone: z.string(),
      email: optionalEmail,
      website: z.string(),
      notes: z.string(),
    })
    .superRefine((data, ctx) => {
      const cif = normalizeTaxId(data.cif);
      if (!cif || data.cif === currentCif || !isSpain(data.country)) return;
      if (!isValidSpanishNif(cif)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "No es válido: revisa los números y la letra",
          path: ["cif"],
        });
      }
    });

export const contactSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  position: z.string(),
  phone: z.string(),
  email: optionalEmail,
  notes: z.string(),
  projectIds: z.array(z.string()),
});
