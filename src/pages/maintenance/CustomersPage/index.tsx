import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconId} from "@tabler/icons-react";
import CrudPage from "@/components/CrudPage";
import FilterSelect from "@/components/FilterSelect";
import LinkTable from "@/components/LinkTable";
import {Badge} from "@/components/ui/badge";
import {useCustomers, useDeleteCustomer} from "@/hooks/useQueries";
import {CUSTOMER_TYPE_LABEL, CUSTOMER_TYPE_OPTIONS, type Customer} from "@/lib/customers";
import CustomerForm from "./CustomerForm";

const STATUS_OPTIONS = [
  {value: "true", label: "Activos"},
  {value: "false", label: "Inactivos"},
];

const columns: ColumnDef<Customer, unknown>[] = [
  {accessorKey: "code", header: "Código"},
  {
    id: "name",
    header: "Nombre",
    meta: {rowClassName: "min-w-48 whitespace-normal"},
    cell: ({row}) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.name}</span>
        {row.original.commercialName ? (
          <span className="text-xs text-muted-foreground">{row.original.commercialName}</span>
        ) : null}
      </div>
    ),
  },
  {id: "cif", header: "NIF", cell: ({row}) => row.original.cif || "—"},
  {id: "type", header: "Tipo", cell: ({row}) => CUSTOMER_TYPE_LABEL[row.original.type]},
  {id: "city", header: "Localidad", cell: ({row}) => row.original.city || "—"},
  {id: "phone", header: "Teléfono", cell: ({row}) => row.original.phone || "—"},
  {
    id: "projects",
    header: "Obras",
    cell: ({row}) => row.original.projects?.length ?? 0,
  },
  {
    id: "status",
    header: "Estado",
    cell: ({row}) => (
      <div className="flex flex-wrap gap-1">
        <Badge variant={row.original.active ? "success" : "secondary"}>
          {row.original.active ? "Activo" : "Inactivo"}
        </Badge>
        {row.original.missingBillingData.length > 0 ? (
          <Badge
            variant="warning"
            title={`Falta para facturar: ${row.original.missingBillingData.join(", ")}`}
          >
            Datos incompletos
          </Badge>
        ) : null}
      </div>
    ),
  },
];

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({search: "", active: "true", type: ""});
  const {data: result, isLoading, error} = useCustomers({
    page,
    limit: 10,
    search: filters.search || undefined,
    active: filters.active || undefined,
    type: filters.type || undefined,
  });
  const deleteMutation = useDeleteCustomer();

  function changeFilters(patch: Partial<typeof filters>) {
    setFilters((current) => ({...current, ...patch}));
    setPage(1);
  }

  return (
    <CrudPage<Customer>
      path="/mantenimiento/clientes"
      addLabel="Añadir nuevo cliente"
      totalLabel="Total clientes"
      entityName="cliente"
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
      getLabel={(item) => `${item.name} (${item.code})`}
      modalSize="2xl"
      renderForm={(item, onClose) => <CustomerForm item={item} onClose={onClose} />}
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
            label="Tipo de cliente"
            allLabel="Todos los tipos"
            options={CUSTOMER_TYPE_OPTIONS}
            value={filters.type}
            onChange={(type) => changeFilters({type})}
          />
        </>
      }
      renderExtraActions={(item) => (
        <LinkTable
          to={`/mantenimiento/clientes/${item.id}`}
          tooltip="Ver ficha"
          icon={<IconId size={20} className="stroke-green-600" />}
        />
      )}
    />
  );
}
