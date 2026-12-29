import {useState} from "react";
import {IconFileUpload} from "@tabler/icons-react";
import {toast} from "sonner";
import VersionFields from "@/components/documents/VersionFields";
import FormModal from "@/components/FormModal";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {AppSelect} from "@/components/ui/app-select";
import {useUploadDocument} from "@/hooks/useDocumentQueries";
import type {DocumentGroup, DocumentOwner, OwnerDocument} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

const ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

/** Sube un documento nuevo o, con `document`, una versión nueva del que ya existe. */
export default function DocumentUploadForm({
  owner,
  types,
  typeId: initialTypeId = "",
  document,
  onClose,
}: {
  owner: DocumentOwner;
  types: DocumentGroup[];
  typeId?: string;
  document?: OwnerDocument;
  onClose: () => void;
}) {
  const [typeId, setTypeId] = useState(initialTypeId);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dates, setDates] = useState({issueDate: "", signedDate: "", expiryDate: ""});
  const [file, setFile] = useState<File | null>(null);
  const uploadMutation = useUploadDocument();
  const typeName = types.find((type) => type.id === typeId)?.name;

  async function submit() {
    if (!typeId) {
      toast.error("Elige el tipo de documento");
      return;
    }
    if (!file) {
      toast.error("Elige el archivo");
      return;
    }
    if (dates.expiryDate && dates.issueDate && dates.expiryDate < dates.issueDate) {
      toast.error("La caducidad no puede ser anterior a la emisión");
      return;
    }
    try {
      await uploadMutation.mutateAsync({
        documentId: document?.id,
        file,
        fields: document
          ? {...dates, versionNotes: notes}
          : {...owner, ...dates, typeId, title, versionNotes: notes},
      });
      toast.success(document ? "Nueva versión guardada" : "Documento guardado");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "No se ha podido subir el documento"));
    }
  }

  return (
    <FormModal
      title={document ? "Nueva versión" : "Subir documento"}
      icon={<IconFileUpload size={20} className="text-primary" />}
      isPending={uploadMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      {document ? (
        <p className="text-sm text-muted-foreground">
          {[typeName, document.title].filter(Boolean).join(" · ")}. La versión anterior se
          conserva en el historial.
        </p>
      ) : (
        <>
          <AppSelect
            label="Tipo de documento"
            isRequired
            options={types.map((type) => ({value: type.id, label: type.name}))}
            value={typeId}
            onChange={setTypeId}
          />
          <AppInput
            label="Descripción"
            placeholder="Para distinguirlo si hay varios del mismo tipo"
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </>
      )}
      <AppInput
        label="Archivo"
        isRequired
        type="file"
        accept={ACCEPT}
        description="PDF o imagen, hasta 20 MB"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <VersionFields
        value={dates}
        onChange={(patch) => setDates((current) => ({...current, ...patch}))}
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
