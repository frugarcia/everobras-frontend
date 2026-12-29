import {useState} from "react";
import {useParams} from "react-router-dom";
import {IconBuilding, IconEdit, IconPlayerPause, IconPlayerPlay} from "@tabler/icons-react";
import {toast} from "sonner";
import AppTabs, {type AppTab} from "@/components/AppTabs";
import ButtonBordered from "@/components/ButtonBordered";
import RatesPanel from "@/components/commercial/RatesPanel";
import TermsPanel from "@/components/commercial/TermsPanel";
import DocumentsPanel from "@/components/documents/DocumentsPanel";
import GoBackTitle from "@/components/GoBackTitle";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import {Badge} from "@/components/ui/badge";
import WorkRecords from "@/components/WorkRecords";
import {useIsAdmin} from "@/hooks/useAuth";
import {useCustomerDetail} from "@/hooks/useCustomerQueries";
import {useUpdateCustomer} from "@/hooks/useQueries";
import type {CustomerDetail} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";
import CustomerContactsTab from "./CustomerContactsTab";
import CustomerDataTab from "./CustomerDataTab";
import CustomerForm from "./CustomerForm";

/** Condiciones, tarifas y documentación son solo para administradores. */
const adminTabs = (customer: CustomerDetail): AppTab[] => [
  {
    value: "condiciones",
    label: "Condiciones",
    content: (
      <TermsPanel
        path={`/customers/${customer.id}`}
        description="Se copian a cada obra nueva. Los cambios no afectan a las obras que ya existen."
      />
    ),
  },
  {
    value: "tarifas",
    label: "Tarifas",
    content: (
      <RatesPanel
        owner={{customerId: customer.id}}
        title="Tarifas del cliente"
        description="Tienen prioridad sobre la tarifa general, salvo que la obra tenga su propio precio."
      />
    ),
  },
  {
    value: "documentacion",
    label: "Documentación",
    content: (
      <DocumentsPanel
        owner={{customerId: customer.id}}
        ownerName={customer.name}
        title="Documentación del cliente"
      />
    ),
  },
];

export default function CustomerDetailPage() {
  const {id = ""} = useParams();
  const isAdmin = useIsAdmin();
  const {data: customer, isLoading, error} = useCustomerDetail(id);
  const updateMutation = useUpdateCustomer();
  const [isEditing, setIsEditing] = useState(false);

  async function setActive(active: boolean) {
    try {
      await updateMutation.mutateAsync({id, data: {active}});
      toast.success(
        active ? "Cliente activado" : "Cliente desactivado: no aparecerá al crear obras",
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al cambiar el estado"));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <GoBackTitle
            icon={<IconBuilding />}
            title={customer?.name ?? "Ficha de cliente"}
            subtitle={customer?.code}
          />
          {customer ? (
            <Badge variant={customer.active ? "success" : "secondary"}>
              {customer.active ? "Activo" : "Inactivo"}
            </Badge>
          ) : null}
        </div>
        {customer ? (
          <div className="flex flex-wrap gap-3">
            <ButtonBordered
              label={customer.active ? "Desactivar" : "Activar"}
              color={customer.active ? "orange-600" : "green-600"}
              startContent={customer.active ? <IconPlayerPause /> : <IconPlayerPlay />}
              isDisabled={updateMutation.isPending}
              onPress={() => void setActive(!customer.active)}
            />
            <ButtonBordered
              label="Editar datos"
              color="blue-600"
              startContent={<IconEdit />}
              onPress={() => setIsEditing(true)}
            />
          </div>
        ) : null}
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {customer ? (
          <>
            <AppTabs
              tabs={[
                {value: "datos", label: "Datos", content: <CustomerDataTab customer={customer} />},
                {
                  value: "contactos",
                  label: "Contactos",
                  content: <CustomerContactsTab customer={customer} />,
                },
                ...(isAdmin ? adminTabs(customer) : []),
                {
                  value: "historial",
                  label: "Historial",
                  content: <WorkRecords filter={{customerId: customer.id}} />,
                },
              ]}
            />
            <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} size="2xl">
              <ModalContent>
                {isEditing ? (
                  <CustomerForm item={customer} onClose={() => setIsEditing(false)} />
                ) : null}
              </ModalContent>
            </Modal>
          </>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
