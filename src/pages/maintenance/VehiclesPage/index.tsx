import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {useForm} from "@tanstack/react-form";
import {IconClipboardText, IconTruck} from "@tabler/icons-react";
import {toast} from "sonner";
import CrudPage from "@/components/CrudPage";
import FormModal from "@/components/FormModal";
import LinkTable from "@/components/LinkTable";
import {AppInput} from "@/components/ui/app-input";
import {AppSelect} from "@/components/ui/app-select";
import {
  useVehicles,
  useCreateVehicle,
  useUpdateVehicle,
  useDeleteVehicle,
} from "@/hooks/useQueries";
import {getErrorMessage} from "@/lib/errors";
import {fieldErrorProps} from "@/lib/form";
import {
  METER_UNIT_OPTIONS,
  vehicleLabel,
  type MeterUnit,
  type Vehicle,
} from "@/lib/vehicles";
import {vehicleSchema} from "./validations";

const columns: ColumnDef<Vehicle, unknown>[] = [
  {accessorKey: "name", header: "Nombre"},
  {id: "brand", header: "Marca", cell: ({row}) => row.original.brand || "—"},
  {id: "model", header: "Modelo", cell: ({row}) => row.original.model || "—"},
  {id: "year", header: "Año", cell: ({row}) => row.original.year ?? "—"},
  {id: "type", header: "Tipo", cell: ({row}) => row.original.type || "—"},
  {
    id: "chassisNumber",
    header: "Nº bastidor",
    cell: ({row}) => row.original.chassisNumber || "—",
  },
  {id: "plate", header: "Matrícula", cell: ({row}) => row.original.plate || "—"},
];

export function VehicleForm({
  item,
  onClose,
  onCreated,
}: {
  item: Vehicle | null
  onClose: () => void
  onCreated?: (id: string) => void
}) {
  const createMutation = useCreateVehicle();
  const updateMutation = useUpdateVehicle();

  const form = useForm({
    defaultValues: {
      name: item?.name ?? "",
      plate: item?.plate ?? "",
      brand: item?.brand ?? "",
      model: item?.model ?? "",
      year: item?.year == null ? "" : String(item.year),
      type: item?.type ?? "",
      chassisNumber: item?.chassisNumber ?? "",
      meterUnit: (item?.meterUnit ?? "KM") as MeterUnit,
    },
    validators: {onSubmit: vehicleSchema},
    onSubmit: async ({value}) => {
      const data = {
        name: value.name.trim(),
        plate: value.plate.trim() || null,
        brand: value.brand.trim() || null,
        model: value.model.trim() || null,
        year: value.year === "" ? null : Number(value.year),
        type: value.type.trim() || null,
        chassisNumber: value.chassisNumber.trim() || null,
        meterUnit: value.meterUnit,
      };
      try {
        if (item) {
          await updateMutation.mutateAsync({id: item.id, data});
        } else {
          const created = await createMutation.mutateAsync(data);
          onCreated?.(created.id);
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
      title={item ? "Editar vehículo o máquina" : "Nuevo vehículo o máquina"}
      icon={<IconTruck size={20} className="text-primary" />}
      isPending={createMutation.isPending || updateMutation.isPending}
      onCancel={onClose}
      onSubmit={form.handleSubmit}
    >
        <form.Field name="name">
          {(field) => (
            <AppInput
              label="Nombre"
              isRequired
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              {...fieldErrorProps(field)}
            />
          )}
        </form.Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <form.Field name="brand">
            {(field) => (
              <AppInput
                label="Marca"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
          <form.Field name="model">
            {(field) => (
              <AppInput
                label="Modelo"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
          <form.Field name="year">
            {(field) => (
              <AppInput
                label="Año"
                inputMode="numeric"
                maxLength={4}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
          <form.Field name="type">
            {(field) => (
              <AppInput
                label="Tipo"
                placeholder="Excavadora, camión…"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
          <form.Field name="chassisNumber">
            {(field) => (
              <AppInput
                label="Nº bastidor"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
          <form.Field name="plate">
            {(field) => (
              <AppInput
                label="Matrícula"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                {...fieldErrorProps(field)}
              />
            )}
          </form.Field>
        </div>
        <form.Field name="meterUnit">
          {(field) => (
            <AppSelect
              label="Contador (para la ficha de mantenimiento)"
              options={METER_UNIT_OPTIONS}
              value={field.state.value}
              onChange={(value) => field.handleChange((value || "KM") as MeterUnit)}
              {...fieldErrorProps(field)}
            />
          )}
        </form.Field>
    </FormModal>
  );
}

export default function VehiclesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const {data: result, isLoading, error} = useVehicles({
    page,
    limit: 10,
    search: search || undefined,
  });
  const deleteMutation = useDeleteVehicle();

  return (
    <CrudPage<Vehicle>
      path="/mantenimiento/vehiculos"
      addLabel="Añadir vehículo o máquina"
      totalLabel="Total máquinas y vehículos"
      entityName="vehículo"
      columns={columns}
      data={result?.data ?? []}
      total={result?.total ?? 0}
      page={result?.page ?? page}
      limit={result?.limit ?? 10}
      isLoading={isLoading}
      error={error}
      onPageChange={setPage}
      onSearchChange={(s) => {
        setSearch(s);
        setPage(1);
      }}
      deleteMutation={deleteMutation}
      getId={(item) => item.id}
      getLabel={vehicleLabel}
      renderForm={(item, onClose) => <VehicleForm item={item} onClose={onClose} />}
      renderExtraActions={(item) => (
        <LinkTable
          to={`/mantenimiento/vehiculos/${item.id}`}
          tooltip="Ficha de mantenimiento"
          icon={<IconClipboardText size={20} className="stroke-violet-700" />}
        />
      )}
    />
  );
}
