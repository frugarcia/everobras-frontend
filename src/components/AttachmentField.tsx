import {useEffect, useRef, useState} from "react";
import {IconPaperclip, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import FileLink from "@/components/FileLink";
import {Field} from "@/components/ui/app-input";
import {uploadsApi, type ScanFolder} from "@/lib/api";
import {getErrorMessage} from "@/lib/errors";

const ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

export function ScanLink({fileKey, fileName}: {fileKey: string; fileName: string}) {
  return <FileLink fileName={fileName} load={() => uploadsApi.getBlob(fileKey)} />;
}

export function AttachmentField({
  folder,
  fileKey,
  fileName,
  onChange,
  onBusyChange,
}: {
  folder: ScanFolder;
  fileKey: string | null;
  fileName: string | null;
  onChange: (next: {key: string | null; fileName: string | null}) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const busyRef = useRef(false);
  const onBusyChangeRef = useRef(onBusyChange);
  onBusyChangeRef.current = onBusyChange;

  function setBusy(busy: boolean) {
    if (busyRef.current === busy) return;
    busyRef.current = busy;
    setUploading(busy);
    onBusyChangeRef.current?.(busy);
  }

  useEffect(() => {
    return () => {
      if (busyRef.current) onBusyChangeRef.current?.(false);
    };
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const stored = await uploadsApi.create(file, folder);
      onChange({key: stored.key, fileName: stored.fileName});
    } catch (err) {
      toast.error(getErrorMessage(err, "No se ha podido subir el archivo"));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Field label="Escaneo">
      <div className="flex min-h-9 flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
        <ButtonBordered
          type="button"
          label={uploading ? "Subiendo..." : fileKey ? "Cambiar escaneo" : "Adjuntar escaneo"}
          color="blue-600"
          startContent={<IconPaperclip />}
          isLoading={uploading}
          onPress={() => inputRef.current?.click()}
        />
        {fileKey && fileName ? (
          <>
            <ScanLink fileKey={fileKey} fileName={fileName} />
            <ButtonTable
              tooltip="Quitar adjunto"
              icon={<IconTrash size={20} className="stroke-red-600" />}
              onClick={() => onChange({key: null, fileName: null})}
            />
          </>
        ) : (
          <span className="text-sm text-muted-foreground">PDF o imagen, hasta 20 MB</span>
        )}
      </div>
    </Field>
  );
}
