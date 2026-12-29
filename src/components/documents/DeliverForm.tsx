import {useState} from "react";
import {IconSend} from "@tabler/icons-react";
import {toast} from "sonner";
import {CheckList} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {useDeliverDocuments} from "@/hooks/useDocumentQueries";
import {useProjects} from "@/hooks/useQueries";
import {todayISO} from "@/lib/dates";
import type {DocumentGroup} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

/** Anota qué documentos se han entregado a una obra, con la versión de ese momento. */
export default function DeliverForm({
  groups,
  onClose,
}: {
  groups: DocumentGroup[];
  onClose: () => void;
}) {
  const {data: projectsResult} = useProjects({limit: 9999});
  const [projectId, setProjectId] = useState("");
  const [deliveredAt, setDeliveredAt] = useState(todayISO());
  const [notes, setNotes] = useState("");
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  const deliverMutation = useDeliverDocuments();

  const options = groups.flatMap((group) =>
    group.documents
      .filter((document) => document.versions.length > 0)
      .map((document) => ({
        value: document.id,
        label:
          [group.name, document.title].filter(Boolean).join(" · ") +
          (document.status === "CADUCADO" ? " (caducado)" : ""),
      })),
  );

  async function submit() {
    if (!projectId || documentIds.length === 0 || !deliveredAt) {
      toast.error("Elige la obra, la fecha y al menos un documento");
      return;
    }
    try {
      const {created, alreadyDelivered} = await deliverMutation.mutateAsync({
        projectId,
        documentIds,
        deliveredAt,
        notes: notes.trim() || null,
      });
      toast.success(
        `Entregas anotadas: ${created}` +
          (alreadyDelivered > 0 ? ` (${alreadyDelivered} ya constaban)` : ""),
      );
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al anotar la entrega"));
    }
  }

  return (
    <FormModal
      title="Entregar a una obra"
      icon={<IconSend size={20} className="text-primary" />}
      isPending={deliverMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm text-muted-foreground">
        Queda constancia de la versión entregada, aunque después se renueve. La aplicación no
        envía los documentos.
      </p>
      <AppCombobox
        label="Obra"
        isRequired
        options={(projectsResult?.data ?? []).map(
          (project: {id: string; name: string; customer?: {name: string}}) => ({
            value: project.id,
            label: `${project.name} (${project.customer?.name ?? ""})`,
          }),
        )}
        value={projectId}
        onChange={setProjectId}
      />
      <AppInput
        label="Fecha de entrega"
        type="date"
        isRequired
        value={deliveredAt}
        onChange={(event) => setDeliveredAt(event.target.value)}
      />
      <CheckList
        label="Documentos"
        options={options}
        value={documentIds}
        onChange={setDocumentIds}
      />
      <AppInput
        label="Observaciones"
        maxLength={1000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
    </FormModal>
  );
}
