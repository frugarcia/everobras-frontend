import {useEffect, useState} from "react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import Modal, {ModalBody, ModalContent, ModalHeader} from "@/components/Modal";
import {downloadBlob} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

function previewKind(type: string) {
  if (type === "application/pdf") return "pdf";
  if (type === "image/jpeg" || type === "image/png" || type === "image/webp") {
    return "image";
  }
  return "other";
}

/** Nombre de un archivo que, al pulsarlo, se ve en un visor (o se descarga si no se puede ver). */
export default function FileLink({
  fileName,
  load,
}: {
  fileName: string;
  load: () => Promise<Blob>;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [kind, setKind] = useState<"image" | "pdf" | "other">("other");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  async function openFile() {
    setLoading(true);
    try {
      const blob = await load();
      const nextKind = previewKind(blob.type);
      if (nextKind === "other") {
        downloadBlob(blob, fileName);
        return;
      }
      const nextUrl = URL.createObjectURL(blob);
      setUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return nextUrl;
      });
      setKind(nextKind);
      setOpen(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "No se ha podido abrir el archivo"));
    } finally {
      setLoading(false);
    }
  }

  function download() {
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
  }

  return (
    <>
      <button
        type="button"
        className="truncate text-left text-sm text-primary underline"
        onClick={openFile}
        disabled={loading}
      >
        {loading ? "Abriendo..." : fileName}
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} size="5xl">
        <ModalContent>
          <ModalHeader>
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-base font-semibold">{fileName}</span>
              <ButtonBordered
                label="Descargar"
                color="blue-600"
                onPress={download}
              />
            </div>
          </ModalHeader>
          <ModalBody>
            {kind === "image" && url ? (
              <img
                src={url}
                alt={fileName}
                className="max-h-[70vh] w-full object-contain"
              />
            ) : null}
            {kind === "pdf" && url ? (
              <iframe title={fileName} src={url} className="h-[70vh] w-full rounded-md" />
            ) : null}
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
}
