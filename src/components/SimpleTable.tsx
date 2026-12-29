import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import Table from "@/components/Table";

/** Tabla con los datos ya cargados: sin orden ni filtros, solo paginación en cliente. */
export default function SimpleTable<T>({
  title,
  data,
  columns,
  isLoading = false,
  pageSize = 25,
}: {
  title: string;
  data: T[];
  columns: ColumnDef<T, unknown>[];
  isLoading?: boolean;
  pageSize?: number;
}) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: false,
    initialState: {pagination: {pageSize}},
    meta: {isLoading},
  });
  return <Table title={title} config={table} />;
}
