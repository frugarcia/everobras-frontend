import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconId} from "@tabler/icons-react";
import CrudPage from "@/components/CrudPage";
import FilterSelect from "@/components/FilterSelect";
import LinkTable from "@/components/LinkTable";
import {Badge} from "@/components/ui/badge";
import {useDeleteWorker, useWorkers} from "@/hooks/useQueries";
import {useCatalog} from "@/hooks/useWorkerQueries";
import {workerName, type CatalogOption, type Worker} from "@/lib/workers";
import WorkerForm from "./WorkerForm";

const STATUS_OPTIONS = [
  {value: "true", label: "Activos"},
  {value: "false", label: "Inactivos"},
];

const columns: ColumnDef<Worker, unknown>[] = [
  {accessorKey: "code", header: "Código"},
  {
    id: "name",
    header: "Nombre y apellidos",
    cell: ({row}) => <span className="font-medium">{workerName(row.original)}</span>,
  },
  {accessorKey: "dni", header: "DNI/NIE"},
  {id: "phone", header: "Teléfono", cell: ({row}) => row.original.phone || "—"},
  {id: "category", header: "Categoría", cell: ({row}) => row.original.category?.name ?? "—"},
  {
    id: "functions",
    header: "Funciones",
    meta: {rowClassName: "min-w-48 whitespace-normal"},
    cell: ({row}) => row.original.functions.map((option) => option.name).join(", ") || "—",
  },
  {
    id: "active",
    header: "Estado",
    cell: ({row}) => (
      <Badge variant={row.original.active ? "success" : "secondary"}>
        {row.original.active ? "Activo" : "Inactivo"}
      </Badge>
    ),
  },
];

const toOptions = (options: CatalogOption[] | undefined) =>
  (options ?? []).map((option) => ({value: option.id, label: option.name}));

export default function WorkersPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    search: "",
    active: "true",
    categoryId: "",
    functionId: "",
  });
  const {data: categories} = useCatalog("WORKER_CATEGORY");
  const {data: functions} = useCatalog("WORKER_FUNCTION");
  const {data: result, isLoading, error} = useWorkers({
    page,
    limit: 10,
    search: filters.search || undefined,
    active: filters.active || undefined,
    categoryId: filters.categoryId || undefined,
    functionId: filters.functionId || undefined,
  });
  const deleteMutation = useDeleteWorker();

  function changeFilters(patch: Partial<typeof filters>) {
    setFilters((current) => ({...current, ...patch}));
    setPage(1);
  }

  return (
    <CrudPage<Worker>
      path="/mantenimiento/operarios"
      addLabel="Añadir nuevo operario"
      totalLabel="Total operarios"
      entityName="operario"
      columns={columns}
      data={result?.data ?? []}
      total={result?.total ?? 0}
      page={result?.page ?? page}
      limit={result?.limit ?? 10}
      isLoading={isLoading}
      error={error}
      onPageChange={setPage}
      onSearchChange={(search) => changeFilters({search})}
      deleteMutation={deleteMutation}
      getId={(item) => item.id}
      getLabel={(item) => `${workerName(item)} (${item.code})`}
      modalSize="2xl"
      renderForm={(item, onClose) => <WorkerForm item={item} onClose={onClose} />}
      filters={
        <>
          <FilterSelect
            label="Estado"
            allLabel="Todos"
            options={STATUS_OPTIONS}
            value={filters.active}
            onChange={(active) => changeFilters({active})}
          />
          <FilterSelect
            label="Categoría"
            allLabel="Todas las categorías"
            options={toOptions(categories)}
            value={filters.categoryId}
            onChange={(categoryId) => changeFilters({categoryId})}
          />
          <FilterSelect
            label="Función"
            allLabel="Todas las funciones"
            options={toOptions(functions)}
            value={filters.functionId}
            onChange={(functionId) => changeFilters({functionId})}
          />
        </>
      }
      renderExtraActions={(item) => (
        <LinkTable
          to={`/mantenimiento/operarios/${item.id}`}
          tooltip="Ver ficha"
          icon={<IconId size={20} className="stroke-green-600" />}
        />
      )}
    />
  );
}
