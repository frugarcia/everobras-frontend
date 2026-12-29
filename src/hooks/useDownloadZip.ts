import {useState} from "react";
import {toast} from "sonner";
import {documentsApi} from "@/lib/api";
import {downloadBlob} from "@/lib/documents";
import {getBlobErrorMessage} from "@/lib/errors";

/** Descarga un ZIP de documentación; devuelve si ha ido bien. */
export function useDownloadZip() {
  const [isPending, setIsPending] = useState(false);

  async function download(filter: unknown, fileName: string) {
    setIsPending(true);
    try {
      downloadBlob(await documentsApi.zip(filter), fileName);
      return true;
    } catch (err) {
      toast.error(await getBlobErrorMessage(err, "No se ha podido descargar la documentación"));
      return false;
    } finally {
      setIsPending(false);
    }
  }

  return {download, isPending};
}
