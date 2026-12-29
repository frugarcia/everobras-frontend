import {useState} from "react";
import {IconUserCheck, IconUserOff} from "@tabler/icons-react";
import {toast} from "sonner";
import FormModal from "@/components/FormModal";
import {AppInput} from "@/components/ui/app-input";
import {useSetWorkerStatus} from "@/hooks/useWorkerQueries";
import {todayISO} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import {workerName, type WorkerSummary} from "@/lib/workers";

/** Baja o reincorporación, con su fecha: queda anotada en la ficha. */
export default function WorkerStatusForm({
  worker,
  onClose,
}: {
  worker: WorkerSummary;
  onClose: () => void;
}) {
  const [date, setDate] = useState(todayISO());
  const statusMutation = useSetWorkerStatus();
  const activate = !worker.active;

  async function submit() {
    if (!date) {
      toast.error("Indica la fecha");
      return;
    }
    try {
      await statusMutation.mutateAsync({id: worker.id, active: activate, date});
      toast.success(activate ? "Operario reactivado" : "Operario desactivado");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al cambiar el estado"));
    }
  }

  return (
    <FormModal
      title={activate ? "Reactivar operario" : "Desactivar operario"}
      icon={
        activate ? (
          <IconUserCheck size={20} className="text-primary" />
        ) : (
          <IconUserOff size={20} className="text-primary" />
        )
      }
      submitLabel={activate ? "Reactivar" : "Desactivar"}
      isPending={statusMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm">
        {activate
          ? `${workerName(worker)} volverá a aparecer al crear albaranes y partes, con el mismo código.`
          : `${workerName(worker)} dejará de aparecer al crear albaranes y partes. Su ficha, sus documentos y su historial se conservan.`}
      </p>
      <AppInput
        label={activate ? "Fecha de reincorporación" : "Fecha de baja"}
        type="date"
        isRequired
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
    </FormModal>
  );
}
