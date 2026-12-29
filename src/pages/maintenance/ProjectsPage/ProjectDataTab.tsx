import {useState} from "react";
import {Link} from "react-router-dom";
import {IconAddressBook, IconEdit} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import {CheckList} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import ItemCard from "@/components/ItemCard";
import Modal, {ModalContent} from "@/components/Modal";
import SectionTitle from "@/components/SectionTitle";
import {Card, CardContent} from "@/components/ui/card";
import {useCustomerDetail, useSetProjectContacts} from "@/hooks/useCustomerQueries";
import {formatAudit} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import type {ProjectDetail} from "@/lib/projects";

function ProjectContactsForm({project, onClose}: {project: ProjectDetail; onClose: () => void}) {
  const {data: customer} = useCustomerDetail(project.customerId);
  const [contactIds, setContactIds] = useState(project.contacts.map((contact) => contact.id));
  const saveMutation = useSetProjectContacts(project.id);

  async function submit() {
    try {
      await saveMutation.mutateAsync(contactIds);
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar los contactos"));
    }
  }

  return (
    <FormModal
      title="Contactos de la obra"
      icon={<IconAddressBook size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <CheckList
        label={`Contactos de ${project.customer.name}`}
        options={(customer?.contacts ?? []).map((contact) => ({
          value: contact.id,
          label: [contact.name, contact.position].filter(Boolean).join(" · "),
        }))}
        emptyMessage="El cliente no tiene contactos: añádelos en su ficha"
        value={contactIds}
        onChange={setContactIds}
      />
    </FormModal>
  );
}

export default function ProjectDataTab({project}: {project: ProjectDetail}) {
  const [isEditingContacts, setIsEditingContacts] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ItemCard label="Obra" value={project.name} />
          <ItemCard
            label="Cliente"
            value={
              <Link
                to={`/mantenimiento/clientes/${project.customerId}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {project.customer.name}
              </Link>
            }
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <SectionTitle title="Contactos de la obra">
          <ButtonBordered
            label="Elegir contactos"
            color="blue-600"
            startContent={<IconEdit />}
            onPress={() => setIsEditingContacts(true)}
          />
        </SectionTitle>
        {project.contacts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {project.contacts.map((contact) => (
              <ItemCard
                key={contact.id}
                label={contact.position || "Contacto"}
                value={
                  <span className="flex flex-col">
                    <span>{contact.name}</span>
                    {contact.phone ? <span className="font-normal">{contact.phone}</span> : null}
                    {contact.email ? (
                      <span className="font-normal break-all">{contact.email}</span>
                    ) : null}
                  </span>
                }
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Sin contactos asignados.</p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Creada: {formatAudit(project.createdAt, project.createdBy)} · Última modificación:{" "}
        {formatAudit(project.updatedAt, project.updatedBy)}
      </p>

      <Modal isOpen={isEditingContacts} onClose={() => setIsEditingContacts(false)} size="lg">
        <ModalContent>
          {isEditingContacts ? (
            <ProjectContactsForm project={project} onClose={() => setIsEditingContacts(false)} />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
