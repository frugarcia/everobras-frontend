import {useForm} from "@tanstack/react-form";
import {IconUsers} from "@tabler/icons-react";
import {toast} from "sonner";
import {CatalogCheckList, CatalogSelect} from "@/components/CatalogFields";
import {FieldInput, FieldTextarea} from "@/components/FieldInput";
import FormModal from "@/components/FormModal";
import {AppSelect} from "@/components/ui/app-select";
import {useCreateWorker, useUpdateWorker} from "@/hooks/useQueries";
import {toDateInput} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import {WORKDAY_OPTIONS, type Workday, type Worker} from "@/lib/workers";
import {workerSchema} from "./validations";

export default function WorkerForm({
  item,
  onClose,
  onCreated,
}: {
  item: Worker | null;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const createMutation = useCreateWorker();
  const updateMutation = useUpdateWorker();

  const form = useForm({
    defaultValues: {
      firstName: item?.firstName ?? "",
      lastName: item?.lastName ?? "",
      dni: item?.dni ?? "",
      email: item?.email ?? "",
      phone: item?.phone ?? "",
      categoryId: item?.categoryId ?? "",
      functionIds: item?.functions.map((option) => option.id) ?? [],
      contractTypeId: item?.contractTypeId ?? "",
      workday: (item?.workday ?? "") as string,
      hireDate: toDateInput(item?.hireDate),
      notes: item?.notes ?? "",
    },
    validators: {onSubmit: workerSchema(item?.dni)},
    onSubmit: async ({value}) => {
      const data = {
        ...value,
        email: value.email.trim() || null,
        phone: value.phone.trim() || null,
        categoryId: value.categoryId || null,
        contractTypeId: value.contractTypeId || null,
        workday: (value.workday || null) as Workday | null,
        hireDate: value.hireDate || null,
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
      title={item ? `Editar operario ${item.code}` : "Nuevo operario"}
      icon={<IconUsers size={20} className="text-primary" />}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="firstName">
          {(field) => <FieldInput field={field} label="Nombre" isRequired />}
        </form.Field>
        <form.Field name="lastName">
          {(field) => <FieldInput field={field} label="Apellidos" isRequired />}
        </form.Field>
        <form.Field name="dni">
          {(field) => <FieldInput field={field} label="DNI/NIE" isRequired />}
        </form.Field>
        <form.Field name="phone">
          {(field) => <FieldInput field={field} label="Teléfono móvil" type="tel" maxLength={30} />}
        </form.Field>
        <form.Field name="email">
          {(field) => <FieldInput field={field} label="Correo electrónico" type="email" />}
        </form.Field>
        <form.Field name="hireDate">
          {(field) => <FieldInput field={field} label="Fecha de incorporación" type="date" />}
        </form.Field>
        <form.Field name="categoryId">
          {(field) => (
            <CatalogSelect
              kind="WORKER_CATEGORY"
              label="Categoría profesional (según contrato)"
              createLabel="Añadir nueva categoría"
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="contractTypeId">
          {(field) => (
            <CatalogSelect
              kind="CONTRACT_TYPE"
              label="Tipo de contrato"
              createLabel="Añadir nuevo tipo de contrato"
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
        <form.Field name="workday">
          {(field) => (
            <AppSelect
              label="Jornada"
              options={[{value: "", label: "Sin indicar"}, ...WORKDAY_OPTIONS]}
              value={field.state.value}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      </div>
      <form.Field name="functionIds">
        {(field) => (
          <CatalogCheckList
            kind="WORKER_FUNCTION"
            label="Funciones habituales"
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <p className="text-xs text-muted-foreground">
        La función no sustituye la autorización, el permiso o la formación exigibles.
      </p>
      <form.Field name="notes">
        {(field) => (
          <FieldTextarea field={field} label="Observaciones profesionales" maxLength={4000} />
        )}
      </form.Field>
    </FormModal>
  );
}
