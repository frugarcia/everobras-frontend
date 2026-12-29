import {useState} from "react";
import {useParams} from "react-router-dom";
import {IconEdit, IconHelmet} from "@tabler/icons-react";
import AppTabs, {type AppTab} from "@/components/AppTabs";
import ButtonBordered from "@/components/ButtonBordered";
import RatesPanel from "@/components/commercial/RatesPanel";
import TermsPanel from "@/components/commercial/TermsPanel";
import GoBackTitle from "@/components/GoBackTitle";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import WorkRecords from "@/components/WorkRecords";
import {useIsAdmin} from "@/hooks/useAuth";
import {useProject} from "@/hooks/useQueries";
import type {ProjectDetail} from "@/lib/projects";
import ProjectDataTab from "./ProjectDataTab";
import ProjectDeliveriesTab from "./ProjectDeliveriesTab";
import ProjectForm from "./ProjectForm";
import ProjectLaborTab from "./ProjectLaborTab";

const adminTabs = (project: ProjectDetail): AppTab[] => [
  {
    value: "condiciones",
    label: "Condiciones",
    content: (
      <TermsPanel
        path={`/projects/${project.id}`}
        fallbackPath={`/customers/${project.customerId}`}
        description="Las de esta obra. Se copian del cliente al crearla y se pueden cambiar aquí."
      />
    ),
  },
  {
    value: "tarifas",
    label: "Tarifas",
    content: (
      <RatesPanel
        owner={{projectId: project.id}}
        title="Precios de la obra"
        description="Tienen prioridad sobre la tarifa del cliente y la general."
      />
    ),
  },
  {
    value: "personal",
    label: "Personal",
    content: <ProjectLaborTab projectId={project.id} />,
  },
  {
    value: "documentacion",
    label: "Documentación entregada",
    content: <ProjectDeliveriesTab projectId={project.id} projectName={project.name} />,
  },
];

export default function ProjectDetailPage() {
  const {id = ""} = useParams();
  const isAdmin = useIsAdmin();
  const {data, isLoading, error} = useProject(id);
  const project = data as ProjectDetail | undefined;
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <GoBackTitle
          icon={<IconHelmet />}
          title={project?.name ?? "Ficha de obra"}
          subtitle={project?.customer.name}
        />
        {project ? (
          <ButtonBordered
            label="Editar datos"
            color="blue-600"
            startContent={<IconEdit />}
            onPress={() => setIsEditing(true)}
          />
        ) : null}
      </div>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        {project ? (
          <>
            <AppTabs
              tabs={[
                {value: "datos", label: "Datos", content: <ProjectDataTab project={project} />},
                ...(isAdmin ? adminTabs(project) : []),
                {
                  value: "historial",
                  label: "Historial",
                  content: <WorkRecords filter={{projectId: project.id}} />,
                },
              ]}
            />
            <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} size="lg">
              <ModalContent>
                {isEditing ? (
                  <ProjectForm item={project} onClose={() => setIsEditing(false)} />
                ) : null}
              </ModalContent>
            </Modal>
          </>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
