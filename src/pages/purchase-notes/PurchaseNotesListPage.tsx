import {useState} from "react";
import {Link} from "react-router-dom";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {IconEdit, IconEye, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonTable from "@/components/ButtonTable";
import LinkTable from "@/components/LinkTable";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import Table from "@/components/Table";
import TitleSegment from "@/components/TitleSegment";
import {AppInput} from "@/components/ui/app-input";
import {useDeletePurchaseNote, usePurchaseNotes} from "@/hooks/useQueries";
import {getErrorMessage} from "@/lib/errors";
import useModalStore from "@/store/useModalStore";
import type {PurchaseNoteRecord} from "./types";

export default function PurchaseNotesListPage() {
  const [globalFilter, setGlobalFilter] = useState("");
  const handleLaunchModal = useModalStore((state) => state.handleLaunchModal);
  const {data = [], isLoading, error} = usePurchaseNotes();
  const notes = data as PurchaseNoteRecord[];
  const deleteMutation = useDeletePurchaseNote();

  function confirmDelete(note: PurchaseNoteRecord) {
    handleLaunchModal({
      title: "Eliminar albarán de compra",
      text: "¿Está seguro que desea eliminar el albarán de compra seleccionado?",
      description: `Nº ${note.number ?? "—"} · ${note.supplier.commercialName}`,
      subText: "El albarán de venta asociado no se elimina.",
      type: "delete",
      promise: async () => {
        try {
          await deleteMutation.mutateAsync(note.id);
          toast.success("Albarán de compra eliminado correctamente");
        } catch (err) {
          toast.error(getErrorMessage(err, "Error al eliminar el albarán de compra"));
        }
      },
    });
  }

  const columns: ColumnDef<PurchaseNoteRecord, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      enableSorting: false,
      meta: {headerClassName: "w-28 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <LinkTable
            to={`/albaranes-compra/${row.original.id}`}
            tooltip="Ver detalle"
            icon={<IconEye size={20} className="stroke-green-600" />}
          />
          <LinkTable
            to={`/albaranes-compra/${row.original.id}/editar`}
            tooltip="Editar albarán de compra"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
          />
          <ButtonTable
            tooltip="Eliminar albarán de compra"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() => confirmDelete(row.original)}
          />
        </div>
      ),
    },
    {
      id: "number",
      header: "Nº Albarán",
      accessorFn: (row) => row.number ?? "",
      cell: ({row}) => (
        <span className="font-medium">{row.original.number ?? "—"}</span>
      ),
    },
    {
      id: "date",
      header: "Fecha",
      accessorKey: "date",
      cell: ({row}) => new Date(row.original.date).toLocaleDateString("es-ES"),
    },
    {
      id: "supplier",
      header: "Proveedor",
      accessorFn: (row) => row.supplier.commercialName,
    },
    {
      id: "project",
      header: "Obra",
      accessorFn: (row) => row.salesDeliveryNote.project.name,
    },
    {
      id: "customer",
      header: "Cliente",
      accessorFn: (row) => row.salesDeliveryNote.project.customer.name,
    },
    {
      id: "salesNote",
      header: "Albarán de venta",
      accessorFn: (row) => row.salesDeliveryNote.number ?? "",
      cell: ({row}) => (
        <Link
          to={`/albaranes/${row.original.salesDeliveryNote.id}`}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {row.original.salesDeliveryNote.number ?? "Sin número"}
        </Link>
      ),
    },
  ];

  const table = useReactTable({
    data: notes,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {globalFilter},
    onGlobalFilterChange: setGlobalFilter,
    initialState: {
      pagination: {pageSize: 15},
      sorting: [{id: "date", desc: true}],
    },
    meta: {isLoading},
  });

  return (
    <div className="flex w-full flex-col gap-6">
      <TitleSegment path="/albaranes-compra" />
      <div className="flex flex-col gap-6 py-4">
        <AppInput
          type="text"
          label="Buscar..."
          placeholder="Número, proveedor, obra o albarán de venta"
          value={globalFilter}
          onChange={(ev) => setGlobalFilter(ev.target.value)}
          isClearable
          onClear={() => setGlobalFilter("")}
        />
        <RenderWhenLoad isLoading={false} error={error}>
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium text-muted-foreground">
              Total albaranes de compra: {table.getFilteredRowModel().rows.length}
            </p>
            <Table title="Tabla de albaranes de compra" config={table} />
          </div>
        </RenderWhenLoad>
      </div>
    </div>
  );
}
