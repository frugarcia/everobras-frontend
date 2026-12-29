import {useForm} from "@tanstack/react-form";
import {IconBuilding} from "@tabler/icons-react";
import {toast} from "sonner";
import {FieldInput, FieldTextarea} from "@/components/FieldInput";
import FormModal from "@/components/FormModal";
import {AppSelect} from "@/components/ui/app-select";
import {useCreateCustomer, useUpdateCustomer} from "@/hooks/useQueries";
import {CUSTOMER_TYPE_OPTIONS, type Customer, type CustomerType} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";
import {customerSchema} from "./validations";

export default function CustomerForm({
  item,
  onClose,
  onCreated,
}: {
  item: Customer | null;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();

  const form = useForm({
    defaultValues: {
      type: (item?.type ?? "EMPRESA") as string,
      name: item?.name ?? "",
      commercialName: item?.commercialName ?? "",
      cif: item?.cif ?? "",
      address: item?.address ?? "",
      postalCode: item?.postalCode ?? "",
      city: item?.city ?? "",
      province: item?.province ?? "",
      country: item?.country ?? "España",
      phone: item?.phone ?? "",
      email: item?.email ?? "",
      website: item?.website ?? "",
      notes: item?.notes ?? "",
    },
    validators: {onSubmit: customerSchema(item?.cif ?? "")},
    onSubmit: async ({value}) => {
      const data = {
        type: value.type as CustomerType,
        name: value.name,
        commercialName: value.commercialName.trim() || null,
        cif: value.cif.trim() || null,
        address: value.address.trim() || null,
        postalCode: value.postalCode.trim() || null,
        city: value.city.trim() || null,
        province: value.province.trim() || null,
        country: value.country,
        phone: value.phone.trim() || null,
        email: value.email.trim() || null,
        website: value.website.trim() || null,
        notes: value.notes.trim() || null,
      };
      try {
        if (item) {
          await updateMutation.mutateAsync({id: item.id, data});
        } else {
          const created = await createMutation.mutateAsync(data);
          onCreated?.(created.id);
        }
        toast.success(item ? "Cambios guardados" : "Registro creado correctamente");
        onClose();
      } catch (err) {
        toast.error(getErrorMessage(err, "Error al guardar el registro"));
      }
    },
  });

  return (
    <FormModal
      title={item ? `Editar cliente ${item.code}` : "Nuevo cliente"}
      icon={<IconBuilding size={20} className="text-primary" />}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
      {item ? null : (
        <p className="text-sm text-muted-foreground">
          Para un presupuesto basta con el nombre. Los datos fiscales se pueden completar más
          adelante, antes de facturar.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="name">
          {(field) => <FieldInput field={field} label="Nombre o razón social" isRequired />}
        </form.Field>
        <form.Field name="commercialName">
          {(field) => <FieldInput field={field} label="Nombre comercial" maxLength={200} />}
        </form.Field>
        <form.Field name="type">
          {(field) => (
            <AppSelect
              label="Tipo de cliente"
              options={CUSTOMER_TYPE_OPTIONS}
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="cif">
          {(field) => <FieldInput field={field} label="NIF / DNI / NIE" />}
        </form.Field>
        <form.Field name="address">
          {(field) => <FieldInput field={field} label="Domicilio fiscal" maxLength={300} />}
        </form.Field>
        <form.Field name="postalCode">
          {(field) => <FieldInput field={field} label="Código postal" maxLength={20} />}
        </form.Field>
        <form.Field name="city">
          {(field) => <FieldInput field={field} label="Localidad" maxLength={200} />}
        </form.Field>
        <form.Field name="province">
          {(field) => <FieldInput field={field} label="Provincia" maxLength={200} />}
        </form.Field>
        <form.Field name="country">
          {(field) => <FieldInput field={field} label="País" maxLength={100} />}
        </form.Field>
        <form.Field name="phone">
          {(field) => <FieldInput field={field} label="Teléfono" type="tel" maxLength={30} />}
        </form.Field>
        <form.Field name="email">
          {(field) => <FieldInput field={field} label="Correo electrónico" type="email" />}
        </form.Field>
        <form.Field name="website">
          {(field) => <FieldInput field={field} label="Página web" maxLength={200} />}
        </form.Field>
      </div>
      <form.Field name="notes">
        {(field) => <FieldTextarea field={field} label="Observaciones" maxLength={4000} />}
      </form.Field>
    </FormModal>
  );
}
