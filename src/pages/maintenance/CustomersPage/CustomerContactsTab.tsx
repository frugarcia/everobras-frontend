import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {useForm} from "@tanstack/react-form";
import {IconAddressBook, IconEdit, IconPlus, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {CheckList} from "@/components/CheckField";
import {FieldInput} from "@/components/FieldInput";
import FormModal from "@/components/FormModal";
import Modal, {ModalContent} from "@/components/Modal";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {useDeleteContact, useSaveContact} from "@/hooks/useCustomerQueries";
import type {CustomerDetail} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";
import {contactSchema} from "./validations";

type Contact = CustomerDetail["contacts"][number];

function ContactForm({
  customer,
  item,
  onClose,
}: {
  customer: CustomerDetail;
  item: Contact | null;
  onClose: () => void;
}) {
  const saveMutation = useSaveContact(customer.id);
  const form = useForm({
    defaultValues: {
      name: item?.name ?? "",
      position: item?.position ?? "",
      phone: item?.phone ?? "",
      email: item?.email ?? "",
      notes: item?.notes ?? "",
      projectIds: item?.projects.map((project) => project.id) ?? [],
    },
    validators: {onSubmit: contactSchema},
    onSubmit: async ({value}) => {
      try {
        await saveMutation.mutateAsync({
          id: item?.id,
          data: {
            name: value.name,
            position: value.position.trim() || null,
            phone: value.phone.trim() || null,
            email: value.email.trim() || null,
            notes: value.notes.trim() || null,
            projectIds: value.projectIds,
          },
        });
        toast.success(item ? "Cambios guardados" : "Registro creado correctamente");
        onClose();
      } catch (err) {
        toast.error(getErrorMessage(err, "Error al guardar el contacto"));
      }
    },
  });

  return (
    <FormModal
      title={item ? "Editar contacto" : "Nuevo contacto"}
      icon={<IconAddressBook size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="name">
          {(field) => <FieldInput field={field} label="Nombre" isRequired maxLength={200} />}
        </form.Field>
        <form.Field name="position">
          {(field) => <FieldInput field={field} label="Cargo o departamento" maxLength={200} />}
        </form.Field>
        <form.Field name="phone">
          {(field) => <FieldInput field={field} label="Teléfono" type="tel" maxLength={30} />}
        </form.Field>
        <form.Field name="email">
          {(field) => <FieldInput field={field} label="Correo electrónico" type="email" />}
        </form.Field>
      </div>
      <form.Field name="notes">
        {(field) => <FieldInput field={field} label="Observaciones" maxLength={2000} />}
      </form.Field>
      <form.Field name="projectIds">
        {(field) => (
          <CheckList
            label="Obras en las que es contacto"
            options={customer.projects.map((project) => ({
              value: project.id,
              label: project.name,
            }))}
            emptyMessage="El cliente todavía no tiene obras"
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
    </FormModal>
  );
}

export default function CustomerContactsTab({customer}: {customer: CustomerDetail}) {
  const deleteMutation = useDeleteContact(customer.id);
  const confirmDelete = useConfirmDelete();
  // undefined = cerrado, null = nuevo
  const [editContact, setEditContact] = useState<Contact | null | undefined>(undefined);

  const columns: ColumnDef<Contact, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Editar"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditContact(row.original)}
          />
          <ButtonTable
            tooltip="Eliminar"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Eliminar contacto",
                text: "¿Está seguro que desea eliminar este contacto?",
                description: row.original.name,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {
      id: "name",
      header: "Nombre",
      cell: ({row}) => <span className="font-medium">{row.original.name}</span>,
    },
    {id: "position", header: "Cargo", cell: ({row}) => row.original.position || "—"},
    {id: "phone", header: "Teléfono", cell: ({row}) => row.original.phone || "—"},
    {id: "email", header: "Email", cell: ({row}) => row.original.email || "—"},
    {
      id: "projects",
      header: "Obras",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.projects.map((project) => project.name).join(", ") || "—",
    },
    {
      id: "notes",
      header: "Observaciones",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title="Personas de contacto">
        <ButtonBordered
          label="Añadir contacto"
          color="green-600"
          startContent={<IconPlus />}
          onPress={() => setEditContact(null)}
        />
      </SectionTitle>
      <SimpleTable title="Personas de contacto" data={customer.contacts} columns={columns} />
      <Modal isOpen={editContact !== undefined} onClose={() => setEditContact(undefined)} size="xl">
        <ModalContent>
          {editContact !== undefined ? (
            <ContactForm
              customer={customer}
              item={editContact}
              onClose={() => setEditContact(undefined)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
