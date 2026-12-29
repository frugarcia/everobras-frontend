import {useState} from "react";
import {IconFileText} from "@tabler/icons-react";
import {toast} from "sonner";
import VersionFields from "@/components/documents/VersionFields";
import FormModal from "@/components/FormModal";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {useUpdateDocument} from "@/hooks/useDocumentQueries";
import {toDateInput} from "@/lib/dates";
import type {OwnerDocument} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

/** Corrige los datos de la última versión; para cambiar el archivo se sube una nueva. */
export default function DocumentEditForm({
  document,
  onClose,
}: {
  document: OwnerDocument;
  onClose: () => void;
}) {
  const [current] = document.versions;
  const [title, setTitle] = useState(document.title ?? "");
  const [notes, setNotes] = useState(current?.notes ?? "");
  const [dates, setDates] = useState({
    issueDate: toDateInput(current?.issueDate),
    signedDate: toDateInput(current?.signedDate),
    expiryDate: toDateInput(current?.expiryDate),
  });
  const updateMutation = useUpdateDocument();

  async function submit() {
    if (dates.expiryDate && dates.issueDate && dates.expiryDate < dates.issueDate) {
      toast.error("La caducidad no puede ser anterior a la emisión");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        id: document.id,
        data: {
          title: title.trim() || null,
          notes: document.notes,
          issueDate: dates.issueDate || null,
          signedDate: dates.signedDate || null,
          expiryDate: dates.expiryDate || null,
          versionNotes: notes.trim() || null,
        },
      });
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el documento"));
    }
  }

  return (
    <FormModal
      title="Editar datos del documento"
      icon={<IconFileText size={20} className="text-primary" />}
      isPending={updateMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <AppInput
        label="Descripción"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <VersionFields
        value={dates}
        onChange={(patch) => setDates((value) => ({...value, ...patch}))}
      />
      <AppTextarea
        label="Observaciones"
        maxLength={1000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
    </FormModal>
  );
}
