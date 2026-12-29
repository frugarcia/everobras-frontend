import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconCoinEuro, IconEdit, IconPlus, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import FormModal from "@/components/FormModal";
import ItemCard from "@/components/ItemCard";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import YearPicker from "@/components/YearPicker";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {
  useDeleteWorkerCost,
  useSaveWorkerCost,
  useWorkerCosts,
  useWorkerLabor,
} from "@/hooks/useWorkerQueries";
import {formatEuros, formatHours, parseWrittenAmount, writtenAmount} from "@/lib/amounts";
import {formatMonth, todayISO} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import {laborCost, type WorkerCost, type WorkerLabor} from "@/lib/workers";

const total = (cost: WorkerCost) =>
  cost.grossSalary + cost.employerSocialSecurity + cost.otherCosts;

function CostForm({
  workerId,
  item,
  previous,
  onClose,
}: {
  workerId: string;
  item: WorkerCost | null;
  /** Al añadir un periodo se parte de los importes del último. */
  previous?: WorkerCost;
  onClose: () => void;
}) {
  const base = item ?? previous;
  const [validFrom, setValidFrom] = useState((item?.validFrom ?? todayISO()).slice(0, 7));
  const [grossSalary, setGrossSalary] = useState(writtenAmount(base?.grossSalary));
  const [socialSecurity, setSocialSecurity] = useState(
    writtenAmount(base?.employerSocialSecurity),
  );
  const [otherCosts, setOtherCosts] = useState(writtenAmount(base?.otherCosts ?? 0));
  const [notes, setNotes] = useState(item?.notes ?? "");
  const saveMutation = useSaveWorkerCost(workerId);

  const amounts = {
    grossSalary: parseWrittenAmount(grossSalary),
    employerSocialSecurity: parseWrittenAmount(socialSecurity),
    otherCosts: parseWrittenAmount(otherCosts || "0"),
  };
  const monthlyTotal = Object.values(amounts).reduce<number>((sum, value) => sum + (value ?? 0), 0);

  async function submit() {
    if (!validFrom || Object.values(amounts).includes(null)) {
      toast.error("Indica el mes y los importes (0 si no hay)");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        id: item?.id,
        data: {validFrom, ...amounts, notes: notes.trim() || null},
      });
      toast.success(item ? "Cambios guardados" : "Registro creado correctamente");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el coste"));
    }
  }

  return (
    <FormModal
      title={item ? "Editar coste mensual" : "Nuevo coste mensual"}
      icon={<IconCoinEuro size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm text-muted-foreground">
        Importes al mes, con las pagas extra prorrateadas. Se aplican desde el mes indicado hasta
        que haya otro registro posterior.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AppInput
          label="Desde el mes"
          type="month"
          isRequired
          value={validFrom}
          onChange={(event) => setValidFrom(event.target.value)}
        />
        <AppInput
          label="Salario bruto (€/mes)"
          isRequired
          inputMode="decimal"
          value={grossSalary}
          onChange={(event) => setGrossSalary(event.target.value)}
        />
        <AppInput
          label="Seguridad Social de empresa (€/mes)"
          isRequired
          inputMode="decimal"
          value={socialSecurity}
          onChange={(event) => setSocialSecurity(event.target.value)}
        />
        <AppInput
          label="Otros costes (€/mes)"
          inputMode="decimal"
          value={otherCosts}
          onChange={(event) => setOtherCosts(event.target.value)}
        />
      </div>
      <p className="text-sm font-medium">Total al mes: {formatEuros(monthlyTotal)}</p>
      <AppTextarea
        label="Observaciones"
        maxLength={2000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
    </FormModal>
  );
}

const monthColumns: ColumnDef<WorkerLabor["months"][number], unknown>[] = [
  {
    id: "month",
    header: "Mes",
    cell: ({row}) => formatMonth(row.original.month) + (row.original.inProgress ? " (en curso)" : ""),
  },
  {
    id: "cost",
    header: "Coste",
    cell: ({row}) => (row.original.cost == null ? "Sin registrar" : formatEuros(row.original.cost)),
  },
  {id: "hours", header: "Horas productivas", cell: ({row}) => formatHours(row.original.hours)},
  {
    id: "costPerHour",
    header: "Coste por hora",
    cell: ({row}) =>
      row.original.costPerHour == null ? "—" : formatEuros(row.original.costPerHour),
  },
];

const projectColumns: ColumnDef<WorkerLabor["projects"][number], unknown>[] = [
  {id: "project", header: "Obra", cell: ({row}) => row.original.project?.name ?? "—"},
  {id: "customer", header: "Cliente", cell: ({row}) => row.original.project?.customer.name ?? "—"},
  {id: "hours", header: "Horas", cell: ({row}) => formatHours(row.original.hours)},
  {
    id: "cost",
    header: "Coste imputado",
    cell: ({row}) => laborCost(row.original),
  },
];

export default function WorkerCostsTab({workerId}: {workerId: string}) {
  const [year, setYear] = useState(new Date().getFullYear());
  const {data: costs, isLoading: costsLoading, error: costsError} = useWorkerCosts(workerId);
  const {data: labor, isLoading, error} = useWorkerLabor(workerId, year);
  const deleteMutation = useDeleteWorkerCost(workerId);
  const confirmDelete = useConfirmDelete();
  // undefined = cerrado, null = nuevo
  const [editCost, setEditCost] = useState<WorkerCost | null | undefined>(undefined);

  const costColumns: ColumnDef<WorkerCost, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Editar"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditCost(row.original)}
          />
          <ButtonTable
            tooltip="Eliminar"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Eliminar coste",
                text: "¿Está seguro que desea eliminar este coste? Cambiará el cálculo de esos meses.",
                description: `Desde ${formatMonth(row.original.validFrom)}`,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {id: "validFrom", header: "Desde", cell: ({row}) => formatMonth(row.original.validFrom)},
    {id: "gross", header: "Salario bruto", cell: ({row}) => formatEuros(row.original.grossSalary)},
    {
      id: "socialSecurity",
      header: "Seg. Social empresa",
      cell: ({row}) => formatEuros(row.original.employerSocialSecurity),
    },
    {id: "other", header: "Otros costes", cell: ({row}) => formatEuros(row.original.otherCosts)},
    {
      id: "total",
      header: "Total al mes",
      cell: ({row}) => <span className="font-medium">{formatEuros(total(row.original))}</span>,
    },
    {
      id: "notes",
      header: "Observaciones",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SectionTitle title="Coste mensual" description="Cada registro vale hasta el siguiente.">
          <ButtonBordered
            label="Añadir coste"
            color="green-600"
            startContent={<IconPlus />}
            onPress={() => setEditCost(null)}
          />
        </SectionTitle>
        <RenderWhenLoad isLoading={costsLoading} error={costsError}>
          <SimpleTable title="Coste mensual" data={costs ?? []} columns={costColumns} />
        </RenderWhenLoad>
      </div>

      <div className="flex flex-col gap-3">
        <SectionTitle
          title="Coste y horas del año"
          description="Las horas productivas son las trabajadas según los partes internos."
        >
          <YearPicker year={year} onChange={setYear} />
        </SectionTitle>
        <RenderWhenLoad isLoading={isLoading} error={error}>
          {labor ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <ItemCard
                  label="Coste acumulado"
                  value={
                    labor.months.some((month) => month.cost != null)
                      ? formatEuros(labor.cost)
                      : "Sin registrar"
                  }
                />
                <ItemCard label="Horas productivas" value={formatHours(labor.hours)} />
                <ItemCard
                  label="Coste medio por hora"
                  value={labor.costPerHour == null ? "—" : formatEuros(labor.costPerHour)}
                />
              </div>
              <SimpleTable title="Meses" data={labor.months} columns={monthColumns} />
              <SectionTitle
                title="Coste imputado a obras"
                description="El coste de cada mes se reparte entre las obras según sus horas."
              />
              <SimpleTable title="Obras" data={labor.projects} columns={projectColumns} />
            </div>
          ) : null}
        </RenderWhenLoad>
      </div>

      <Modal isOpen={editCost !== undefined} onClose={() => setEditCost(undefined)} size="xl">
        <ModalContent>
          {editCost !== undefined ? (
            <CostForm
              workerId={workerId}
              item={editCost}
              previous={costs?.[0]}
              onClose={() => setEditCost(undefined)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
