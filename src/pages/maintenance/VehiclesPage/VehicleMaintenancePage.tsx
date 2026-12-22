import {useState} from "react";
import {useParams} from "react-router-dom";
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {useForm} from "@tanstack/react-form";
import {
  IconClipboardText,
  IconEdit,
  IconPlus,
  IconTool,
  IconTrash,
} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import FormModal from "@/components/FormModal";
import GoBackTitle from "@/components/GoBackTitle";
import ItemCard from "@/components/ItemCard";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import Table from "@/components/Table";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {Card, CardContent} from "@/components/ui/card";
import {
  useCreateVehicleMaintenance,
  useDeleteVehicleMaintenance,
  useUpdateVehicleMaintenance,
  useVehicle,
  useVehicleMaintenances,
} from "@/hooks/useQueries";
import {getErrorMessage} from "@/lib/errors";
import {fieldErrorProps} from "@/lib/form";
import {METER_UNIT_LABEL, type Vehicle} from "@/lib/vehicles";
import useModalStore from "@/store/useModalStore";
import {VehicleForm} from "./index";
import {maintenanceSchema} from "./validations";

interface MaintenanceRecord {
  id: string;
  date: string;
  reading: number | null;
  performedBy: string | null;
  notes: string | null;
}

const formatDate = (value: string) => new Date(value).toLocaleDateString("es-ES");

/** Lectura del contador: sin ceros de relleno ("1250,5", "45.000"). */
const readingFormat = new Intl.NumberFormat("es-ES", {maximumFractionDigits: 3});

function MaintenanceForm({
  vehicle,
  item,
  onClose,
}: {
  vehicle: Vehicle
  item: MaintenanceRecord | null
  onClose: () => void
}) {
  const createMutation = useCreateVehicleMaintenance();
  const updateMutation = useUpdateVehicleMaintenance();
  const readingLabel = METER_UNIT_LABEL[vehicle.meterUnit];

  const form = useForm({
    defaultValues: {
      date: (item?.date ?? new Date().toISOString()).split("T")[0],
      reading: item?.reading == null ? "" : String(item.reading),
      performedBy: item?.performedBy ?? "",
      notes: item?.notes ?? "",
    },
    validators: {onSubmit: maintenanceSchema},
    onSubmit: async ({value}) => {
      const data = {
        date: value.date,
        reading: value.reading === "" ? null : Number(value.reading),
        performedBy: value.performedBy.trim() || null,
        notes: value.notes.trim() || null,
      };
      try {
        if (item) {
          await updateMutation.mutateAsync({id: item.id, data});
        } else {
          await createMutation.mutateAsync({...data, vehicleId: vehicle.id});
        }
        toast.success(item ? "Cambios guardados" : "Registro creado correctamente");
        onClose();
      } catch (err) {
        toast.error(getErrorMessage(err, "Error al guardar el registro"));
      }
    },
  });

  return (
    <FormModal
      title={item ? "Editar mantenimiento" : "Nuevo mantenimiento"}
      icon={<IconTool size={20} className="text-primary" />}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="date">
          {(field) => (
            <AppInput
              label="Fecha"
              type="date"
              isRequired
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              {...fieldErrorProps(field)}
            />
          )}
        </form.Field>
        <form.Field name="reading">
          {(field) => (
            <AppInput
              label={readingLabel}
              type="number"
              min="0"
              step="0.001"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              {...fieldErrorProps(field)}
            />
          )}
        </form.Field>
      </div>
      <form.Field name="performedBy">
        {(field) => (
          <AppInput
            label="Realizado por"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            {...fieldErrorProps(field)}
          />
        )}
      </form.Field>
      <form.Field name="notes">
        {(field) => (
          <AppTextarea
            label="Notas"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            {...fieldErrorProps(field)}
          />
        )}
      </form.Field>
    </FormModal>
  );
}

export default function VehicleMaintenancePage() {
  const {id = ""} = useParams();
  const {data: vehicleData, isLoading, error} = useVehicle(id);
  const vehicle = vehicleData as Vehicle | undefined;
  const {
    data: recordsData,
    isLoading: isLoadingRecords,
    error: recordsError,
  } = useVehicleMaintenances(id);
  const deleteMutation = useDeleteVehicleMaintenance();
  const handleLaunchModal = useModalStore((state) => state.handleLaunchModal);

  const [isEditingVehicle, setIsEditingVehicle] = useState(false);
  // undefined = cerrado, null = nuevo, registro = editar
  const [editRecord, setEditRecord] = useState<MaintenanceRecord | null | undefined>(
    undefined,
  );

  function confirmDelete(record: MaintenanceRecord) {
    handleLaunchModal({
      title: "Eliminar mantenimiento",
      text: "¿Está seguro que desea eliminar este registro de mantenimiento?",
      description: [formatDate(record.date), record.notes].filter(Boolean).join(" · "),
      subText: "Esta acción no se podrá deshacer.",
      type: "delete",
      promise: async () => {
        try {
          await deleteMutation.mutateAsync(record.id);
          toast.success("Registro eliminado correctamente");
        } catch (err) {
          toast.error(getErrorMessage(err, "Error al eliminar el registro"));
        }
      },
    });
  }

  const columns: ColumnDef<MaintenanceRecord, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Editar"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditRecord(row.original)}
          />
          <ButtonTable
            tooltip="Eliminar"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() => confirmDelete(row.original)}
          />
        </div>
      ),
    },
    {
      id: "reading",
      header: vehicle ? METER_UNIT_LABEL[vehicle.meterUnit] : "Horas o kilómetros",
      cell: ({row}) =>
        row.original.reading == null ? "—" : readingFormat.format(row.original.reading),
    },
    {
      id: "date",
      header: "Fecha",
      cell: ({row}) => formatDate(row.original.date),
    },
    {
      id: "performedBy",
      header: "Realizado por",
      cell: ({row}) => row.original.performedBy || "—",
    },
    {
      id: "notes",
      header: "Notas",
      meta: {rowClassName: "min-w-64 whitespace-pre-wrap"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  const table = useReactTable({
    data: (recordsData as MaintenanceRecord[] | undefined) ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: false,
    initialState: {pagination: {pageSize: 50}},
    meta: {isLoading: isLoadingRecords},
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <GoBackTitle
          icon={<IconClipboardText />}
          title="Ficha de mantenimiento"
          subtitle={vehicle?.name}
        />
        {vehicle ? (
          <ButtonBordered
            label="Editar datos"
            color="blue-600"
            startContent={<IconEdit />}
            onPress={() => setIsEditingVehicle(true)}
          />
        ) : null}
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {vehicle ? (
          <div className="flex flex-col gap-4">
            <Card>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <ItemCard label="Nº bastidor" value={vehicle.chassisNumber || "—"} />
                  <ItemCard label="Año" value={vehicle.year ?? "—"} />
                  <ItemCard label="Marca" value={vehicle.brand || "—"} />
                  <ItemCard label="Modelo" value={vehicle.model || "—"} />
                  <ItemCard label="Tipo" value={vehicle.type || "—"} />
                  <ItemCard label="Matrícula" value={vehicle.plate || "—"} />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <IconTool size={20} className="text-muted-foreground" />
                <h3 className="text-lg font-semibold">Mantenimiento preventivo</h3>
              </div>
              <ButtonBordered
                label="Añadir mantenimiento"
                color="green-600"
                startContent={<IconPlus />}
                onPress={() => setEditRecord(null)}
              />
            </div>
            {recordsError ? (
              <p className="text-sm text-destructive">
                {getErrorMessage(recordsError, "Error al cargar los mantenimientos")}
              </p>
            ) : (
              <Table title="Mantenimiento preventivo" config={table} />
            )}

            <Modal
              isOpen={isEditingVehicle}
              onClose={() => setIsEditingVehicle(false)}
              size="lg"
            >
              <ModalContent>
                {isEditingVehicle ? (
                  <VehicleForm
                    item={vehicle}
                    onClose={() => setIsEditingVehicle(false)}
                  />
                ) : null}
              </ModalContent>
            </Modal>

            <Modal
              isOpen={editRecord !== undefined}
              onClose={() => setEditRecord(undefined)}
              size="lg"
            >
              <ModalContent>
                {editRecord !== undefined ? (
                  <MaintenanceForm
                    vehicle={vehicle}
                    item={editRecord}
                    onClose={() => setEditRecord(undefined)}
                  />
                ) : null}
              </ModalContent>
            </Modal>
          </div>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
