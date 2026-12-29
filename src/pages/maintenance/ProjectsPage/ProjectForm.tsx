import {useForm} from "@tanstack/react-form";
import {IconHelmet} from "@tabler/icons-react";
import {toast} from "sonner";
import {FieldInput} from "@/components/FieldInput";
import FormModal from "@/components/FormModal";
import {AppCombobox} from "@/components/ui/app-combobox";
import {useCreateProject, useCustomers, useUpdateProject} from "@/hooks/useQueries";
import {customerOptions} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";
import {fieldErrorProps} from "@/lib/form";
import CustomerForm from "@/pages/maintenance/CustomersPage/CustomerForm";
import {projectSchema} from "./validations";

export default function ProjectForm({
  item,
  onClose,
  onCreated,
}: {
  item: {id: string; name: string; customerId: string} | null;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const {data: customersResult} = useCustomers({limit: 9999});
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();

  const form = useForm({
    defaultValues: {
      name: item?.name ?? "",
      customerId: item?.customerId ?? "",
    },
    validators: {onSubmit: projectSchema},
    onSubmit: async ({value}) => {
      try {
        if (item) {
          await updateMutation.mutateAsync({id: item.id, data: value});
        } else {
          const created = await createMutation.mutateAsync(value);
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
      title={item ? "Editar obra" : "Nueva obra"}
      icon={<IconHelmet size={20} className="text-primary" />}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
      <form.Field name="name">
        {(field) => <FieldInput field={field} label="Nombre de la obra" isRequired />}
      </form.Field>
      <form.Field name="customerId">
        {(field) => (
          <AppCombobox
            label="Cliente"
            isRequired
            placeholder="Seleccionar cliente"
            options={customerOptions(customersResult?.data ?? [], field.state.value)}
            value={field.state.value}
            onChange={field.handleChange}
            createLabel="Añadir nuevo cliente"
            createSize="2xl"
            renderCreateForm={(close) => (
              <CustomerForm item={null} onClose={close} onCreated={field.handleChange} />
            )}
            {...fieldErrorProps(field)}
          />
        )}
      </form.Field>
    </FormModal>
  );
}
