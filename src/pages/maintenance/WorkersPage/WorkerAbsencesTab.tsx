import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconCalendarOff, IconCalendarPlus, IconEdit, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import FormModal from "@/components/FormModal";
import ItemCard from "@/components/ItemCard";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {AppInput} from "@/components/ui/app-input";
import {AppSelect} from "@/components/ui/app-select";
import YearPicker from "@/components/YearPicker";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {
  useDeleteAbsence,
  useSaveAbsence,
  useSetVacationAllowance,
  useWorkerYear,
} from "@/hooks/useWorkerQueries";
import {formatNumber, parseWrittenAmount, writtenAmount} from "@/lib/amounts";
import {formatDay, toDateInput} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import {
  ABSENCE_LABEL,
  ABSENCE_OPTIONS,
  type AbsenceType,
  type WorkerAbsence,
} from "@/lib/workers";
import WorkerCalendar from "./WorkerCalendar";

function AbsenceForm({
  workerId,
  item,
  onClose,
}: {
  workerId: string;
  item: WorkerAbsence | null;
  onClose: () => void;
}) {
  const [type, setType] = useState<AbsenceType>(item?.type ?? "VACACIONES");
  const [startDate, setStartDate] = useState(toDateInput(item?.startDate));
  const [endDate, setEndDate] = useState(toDateInput(item?.endDate));
  // Los días de una baja abierta los va contando el servidor.
  const [days, setDays] = useState(item?.endDate ? writtenAmount(item.days) : "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const saveMutation = useSaveAbsence(workerId);

  async function submit() {
    if (!startDate) {
      toast.error("Indica la fecha de inicio");
      return;
    }
    const amount = parseWrittenAmount(days);
    if (days.trim() && !amount) {
      toast.error("Los días tienen que ser un número mayor que cero");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        id: item?.id,
        data: {
          type,
          startDate,
          endDate: endDate || null,
          days: endDate ? amount : null,
          notes: notes.trim() || null,
        },
      });
      toast.success(item ? "Cambios guardados" : "Registro creado correctamente");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el registro"));
    }
  }

  return (
    <FormModal
      title={item ? "Editar ausencia" : "Nueva ausencia"}
      icon={<IconCalendarOff size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <AppSelect
        label="Tipo"
        isRequired
        options={ABSENCE_OPTIONS}
        value={type}
        onChange={(value) => setType((value || "VACACIONES") as AbsenceType)}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AppInput
          label="Desde"
          type="date"
          isRequired
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
        />
        <AppInput
          label="Hasta (incluido)"
          type="date"
          isRequired={type !== "BAJA"}
          description={type === "BAJA" ? "Vacía si sigue de baja" : undefined}
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
        />
        <AppInput
          label="Días"
          inputMode="decimal"
          isDisabled={!endDate}
          description="Vacío: días naturales"
          value={days}
          onChange={(event) => setDays(event.target.value)}
        />
      </div>
      <AppInput
        label="Observaciones"
        maxLength={500}
        description={
          type === "BAJA" ? "No escribas el diagnóstico ni ningún otro dato médico." : undefined
        }
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
    </FormModal>
  );
}

function AllowanceForm({
  workerId,
  year,
  allowance,
  onClose,
}: {
  workerId: string;
  year: number;
  allowance: number | null;
  onClose: () => void;
}) {
  const [days, setDays] = useState(writtenAmount(allowance));
  const saveMutation = useSetVacationAllowance(workerId);

  async function submit() {
    const amount = parseWrittenAmount(days);
    if (amount == null) {
      toast.error("Indica los días que le corresponden");
      return;
    }
    try {
      await saveMutation.mutateAsync({year, days: amount});
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar los días"));
    }
  }

  return (
    <FormModal
      title={`Vacaciones de ${year}`}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <AppInput
        label="Días que le corresponden"
        isRequired
        inputMode="decimal"
        value={days}
        onChange={(event) => setDays(event.target.value)}
      />
    </FormModal>
  );
}

export default function WorkerAbsencesTab({workerId}: {workerId: string}) {
  const [year, setYear] = useState(new Date().getFullYear());
  const {data, isLoading, error} = useWorkerYear(workerId, year);
  const deleteMutation = useDeleteAbsence(workerId);
  const confirmDelete = useConfirmDelete();
  // undefined = cerrado, null = nueva
  const [editAbsence, setEditAbsence] = useState<WorkerAbsence | null | undefined>(undefined);
  const [isAllowanceOpen, setIsAllowanceOpen] = useState(false);

  const columns: ColumnDef<WorkerAbsence, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Editar"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditAbsence(row.original)}
          />
          <ButtonTable
            tooltip="Eliminar"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Eliminar ausencia",
                text: "¿Está seguro que desea eliminar esta ausencia?",
                description: `${ABSENCE_LABEL[row.original.type]} · ${formatDay(row.original.startDate)}`,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {id: "type", header: "Tipo", cell: ({row}) => ABSENCE_LABEL[row.original.type]},
    {id: "startDate", header: "Desde", cell: ({row}) => formatDay(row.original.startDate)},
    {
      id: "endDate",
      header: "Hasta",
      cell: ({row}) => (row.original.endDate ? formatDay(row.original.endDate) : "Sigue abierta"),
    },
    {id: "days", header: "Días", cell: ({row}) => formatNumber(row.original.days)},
    {
      id: "notes",
      header: "Observaciones",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  const vacation = data?.vacation;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <YearPicker year={year} onChange={setYear} />
        <ButtonBordered
          label="Añadir ausencia"
          color="green-600"
          startContent={<IconCalendarPlus />}
          onPress={() => setEditAbsence(null)}
        />
      </div>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        {data && vacation ? (
          <>
            <div className="flex flex-col gap-3">
              <SectionTitle title="Vacaciones">
                <ButtonBordered
                  label="Días que le corresponden"
                  color="blue-600"
                  startContent={<IconEdit />}
                  onPress={() => setIsAllowanceOpen(true)}
                />
              </SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <ItemCard
                  label="Le corresponden"
                  value={
                    vacation.allowance == null ? "Sin definir" : formatNumber(vacation.allowance)
                  }
                />
                <ItemCard label="Disfrutadas" value={formatNumber(vacation.enjoyed)} />
                <ItemCard label="Programadas" value={formatNumber(vacation.planned)} />
                <ItemCard
                  label="Pendientes"
                  value={vacation.pending == null ? "—" : formatNumber(vacation.pending)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <SectionTitle title="Ausencias del año" />
              <SimpleTable title="Ausencias del año" data={data.absences} columns={columns} />
            </div>
            <div className="flex flex-col gap-3">
              <SectionTitle
                title="Calendario"
                description="Los días trabajados salen de los partes internos."
              />
              <WorkerCalendar data={data} />
            </div>
          </>
        ) : null}
      </RenderWhenLoad>

      <Modal isOpen={editAbsence !== undefined} onClose={() => setEditAbsence(undefined)} size="xl">
        <ModalContent>
          {editAbsence !== undefined ? (
            <AbsenceForm
              workerId={workerId}
              item={editAbsence}
              onClose={() => setEditAbsence(undefined)}
            />
          ) : null}
        </ModalContent>
      </Modal>
      <Modal isOpen={isAllowanceOpen} onClose={() => setIsAllowanceOpen(false)} size="md">
        <ModalContent>
          {isAllowanceOpen ? (
            <AllowanceForm
              workerId={workerId}
              year={year}
              allowance={vacation?.allowance ?? null}
              onClose={() => setIsAllowanceOpen(false)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
