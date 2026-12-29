import {useState, type ReactNode} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {
  IconCurrencyEuro,
  IconEdit,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {CheckField} from "@/components/CheckField";
import {RateCreateForm, RateEditForm, RatePriceForm} from "@/components/commercial/RateForms";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {Badge} from "@/components/ui/badge";
import {useRates, useUpdateRate} from "@/hooks/useCustomerQueries";
import {formatUnitPrice} from "@/lib/amounts";
import {
  rateConcept,
  rateStatus,
  type Rate,
  type RateOwner,
  type RateStatus,
} from "@/lib/customers";
import {formatDay, todayISO} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";

const STATUS: Record<
  RateStatus,
  {label: string; variant: "success" | "warning" | "secondary" | "outline"}
> = {
  VIGENTE: {label: "Vigente", variant: "success"},
  FUTURA: {label: "Futura", variant: "warning"},
  CERRADA: {label: "Anterior", variant: "outline"},
  INACTIVA: {label: "Desactivada", variant: "secondary"},
};

type Dialog = {kind: "create"} | {kind: "price"; rate: Rate} | {kind: "edit"; rate: Rate};

/** Tarifas de un cliente, de una obra o, sin `owner`, la general. */
export default function RatesPanel({
  owner,
  title = "Tarifas",
  description,
}: {
  owner: RateOwner;
  title?: string;
  description: ReactNode;
}) {
  const {data, isLoading, error} = useRates(owner);
  const updateMutation = useUpdateRate();
  const [showHistory, setShowHistory] = useState(false);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const today = todayISO();
  const isCurrent = (rate: Rate) => ["VIGENTE", "FUTURA"].includes(rateStatus(rate, today));
  const rates = (data ?? [])
    .filter((rate) => showHistory || isCurrent(rate))
    .sort((a, b) => rateConcept(a).localeCompare(rateConcept(b), "es"));

  async function setActive(rate: Rate, active: boolean) {
    try {
      await updateMutation.mutateAsync({
        id: rate.id,
        data: {active, description: rate.description, notes: rate.notes},
      });
      toast.success(active ? "Tarifa activada" : "Tarifa desactivada: ya no se sugiere");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al cambiar la tarifa"));
    }
  }

  const columns: ColumnDef<Rate, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-32 text-center"},
      cell: ({row}) => {
        const rate = row.original;
        return (
          <div className="flex items-center justify-center gap-2">
            <ButtonTable
              tooltip="Cambiar precio"
              isDisabled={!isCurrent(rate)}
              icon={<IconCurrencyEuro size={20} className="stroke-green-600" />}
              onClick={() => setDialog({kind: "price", rate})}
            />
            <ButtonTable
              tooltip="Editar"
              icon={<IconEdit size={20} className="stroke-blue-700" />}
              onClick={() => setDialog({kind: "edit", rate})}
            />
            <ButtonTable
              tooltip={rate.active ? "Desactivar" : "Activar"}
              icon={
                rate.active ? (
                  <IconPlayerPause size={20} className="stroke-orange-600" />
                ) : (
                  <IconPlayerPlay size={20} className="stroke-green-600" />
                )
              }
              onClick={() => void setActive(rate, !rate.active)}
            />
          </div>
        );
      },
    },
    {
      id: "concept",
      header: "Concepto",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => (
        <div className="flex flex-col">
          <span className="font-medium">{rateConcept(row.original)}</span>
          {row.original.description ? (
            <span className="text-xs text-muted-foreground">{row.original.description}</span>
          ) : null}
        </div>
      ),
    },
    {accessorKey: "unitType", header: "Unidad"},
    {id: "price", header: "Precio", cell: ({row}) => formatUnitPrice(row.original.price)},
    {id: "validFrom", header: "Desde", cell: ({row}) => formatDay(row.original.validFrom)},
    {id: "validTo", header: "Hasta", cell: ({row}) => formatDay(row.original.validTo)},
    {
      id: "status",
      header: "Estado",
      cell: ({row}) => {
        const status = STATUS[rateStatus(row.original, today)];
        return <Badge variant={status.variant}>{status.label}</Badge>;
      },
    },
    {
      id: "notes",
      header: "Observaciones",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title={title} description={description}>
        <ButtonBordered
          label="Añadir tarifa"
          color="green-600"
          startContent={<IconPlus />}
          onPress={() => setDialog({kind: "create"})}
        />
      </SectionTitle>
      <CheckField
        label="Ver también los precios anteriores y desactivados"
        checked={showHistory}
        onChange={setShowHistory}
      />
      <RenderWhenLoad isLoading={isLoading} error={error}>
        <SimpleTable title={title} data={rates} columns={columns} />
      </RenderWhenLoad>
      <Modal isOpen={dialog !== null} onClose={close} size="2xl">
        <ModalContent>
          {dialog?.kind === "create" ? <RateCreateForm owner={owner} onClose={close} /> : null}
          {dialog?.kind === "price" ? <RatePriceForm rate={dialog.rate} onClose={close} /> : null}
          {dialog?.kind === "edit" ? <RateEditForm rate={dialog.rate} onClose={close} /> : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
