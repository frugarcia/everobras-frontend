import {useState} from "react";
import {IconFileZip} from "@tabler/icons-react";
import {toast} from "sonner";
import {CheckList} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import {Button} from "@/components/ui/app-button";
import {useDocumentTypes} from "@/hooks/useDocumentQueries";
import {useDownloadZip} from "@/hooks/useDownloadZip";
import {useWorkers} from "@/hooks/useQueries";
import {todayISO} from "@/lib/dates";
import {workerName, type Worker} from "@/lib/workers";

/** Documentación CAE vigente de varios operarios en un solo ZIP. */
export default function WorkersZipForm({onClose}: {onClose: () => void}) {
  const {data: workersResult} = useWorkers({limit: 9999, active: "true"});
  const {data: types} = useDocumentTypes("WORKER");
  const [workerIds, setWorkerIds] = useState<string[]>([]);
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const {download, isPending} = useDownloadZip();
  const workers = (workersResult?.data ?? []) as Worker[];

  async function submit() {
    if (workerIds.length === 0) {
      toast.error("Elige al menos un operario");
      return;
    }
    const isDone = await download(
      {workerIds, section: "CAE", ...(typeIds.length > 0 ? {typeIds} : {})},
      `Documentación CAE ${todayISO()}.zip`,
    );
    if (isDone) onClose();
  }

  return (
    <FormModal
      title="Descargar documentación CAE"
      icon={<IconFileZip size={20} className="text-primary" />}
      submitLabel="Descargar ZIP"
      isPending={isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <CheckList
        label="Operarios activos"
        options={workers.map((worker) => ({
          value: worker.id,
          label: `${workerName(worker)} (${worker.code})`,
        }))}
        value={workerIds}
        onChange={setWorkerIds}
        emptyMessage="No hay operarios activos"
        footer={
          <div className="flex gap-2 border-t pt-3">
            <Button
              size="sm"
              variant="outline"
              onPress={() => setWorkerIds(workers.map((worker) => worker.id))}
            >
              Marcar todos
            </Button>
            <Button size="sm" variant="outline" onPress={() => setWorkerIds([])}>
              Quitar todos
            </Button>
          </div>
        }
      />
      <CheckList
        label="Solo estos documentos (si no marcas ninguno, todos)"
        options={(types ?? [])
          .filter((type) => type.cae)
          .map((type) => ({value: type.id, label: type.name}))}
        value={typeIds}
        onChange={setTypeIds}
      />
      <p className="text-xs text-muted-foreground">
        Se incluye la última versión de cada documento, en una carpeta por operario.
      </p>
    </FormModal>
  );
}
