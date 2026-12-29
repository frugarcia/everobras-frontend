import {useState} from "react";
import {useParams} from "react-router-dom";
import {IconEdit, IconUser, IconUserCheck, IconUserOff} from "@tabler/icons-react";
import AppTabs from "@/components/AppTabs";
import ButtonBordered from "@/components/ButtonBordered";
import DocumentsPanel from "@/components/documents/DocumentsPanel";
import GoBackTitle from "@/components/GoBackTitle";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import {Badge} from "@/components/ui/badge";
import {useWorker} from "@/hooks/useWorkerQueries";
import {workerName} from "@/lib/workers";
import WorkerAbsencesTab from "./WorkerAbsencesTab";
import WorkerCostsTab from "./WorkerCostsTab";
import WorkerDataTab from "./WorkerDataTab";
import WorkerForm from "./WorkerForm";
import WorkerHistoryTab from "./WorkerHistoryTab";
import WorkerStatusForm from "./WorkerStatusForm";

export default function WorkerDetailPage() {
  const {id = ""} = useParams();
  const {data: worker, isLoading, error} = useWorker(id);
  const [dialog, setDialog] = useState<"edit" | "status" | null>(null);
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <GoBackTitle
            icon={<IconUser />}
            title={worker ? workerName(worker) : "Ficha de operario"}
            subtitle={worker?.code}
          />
          {worker ? (
            <Badge variant={worker.active ? "success" : "secondary"}>
              {worker.active ? "Activo" : "Inactivo"}
            </Badge>
          ) : null}
        </div>
        {worker ? (
          <div className="flex flex-wrap gap-3">
            <ButtonBordered
              label={worker.active ? "Desactivar" : "Reactivar"}
              color={worker.active ? "orange-600" : "green-600"}
              startContent={worker.active ? <IconUserOff /> : <IconUserCheck />}
              onPress={() => setDialog("status")}
            />
            <ButtonBordered
              label="Editar datos"
              color="blue-600"
              startContent={<IconEdit />}
              onPress={() => setDialog("edit")}
            />
          </div>
        ) : null}
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {worker ? (
          <>
            <AppTabs
              tabs={[
                {value: "datos", label: "Datos", content: <WorkerDataTab worker={worker} />},
                {
                  value: "cae",
                  label: "Documentación CAE",
                  content: (
                    <DocumentsPanel
                      owner={{workerId: worker.id}}
                      ownerName={workerName(worker)}
                      section="CAE"
                      title="Documentación CAE"
                      description="No subas informes médicos: solo el certificado de aptitud."
                    />
                  ),
                },
                {
                  value: "laboral",
                  label: "Documentación laboral",
                  content: (
                    <DocumentsPanel
                      owner={{workerId: worker.id}}
                      ownerName={workerName(worker)}
                      section="LABORAL"
                      title="Documentación laboral"
                      description="Contratos, altas, bajas y nóminas. Los documentos que también son de CAE se ven en las dos pestañas."
                    />
                  ),
                },
                {
                  value: "historial",
                  label: "Historial de trabajo",
                  content: <WorkerHistoryTab workerId={worker.id} />,
                },
                {
                  value: "ausencias",
                  label: "Vacaciones y ausencias",
                  content: <WorkerAbsencesTab workerId={worker.id} />,
                },
                {
                  value: "costes",
                  label: "Costes laborales",
                  content: <WorkerCostsTab workerId={worker.id} />,
                },
              ]}
            />
            <Modal isOpen={dialog === "edit"} onClose={close} size="2xl">
              <ModalContent>
                {dialog === "edit" ? <WorkerForm item={worker} onClose={close} /> : null}
              </ModalContent>
            </Modal>
            <Modal isOpen={dialog === "status"} onClose={close} size="lg">
              <ModalContent>
                {dialog === "status" ? <WorkerStatusForm worker={worker} onClose={close} /> : null}
              </ModalContent>
            </Modal>
          </>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
