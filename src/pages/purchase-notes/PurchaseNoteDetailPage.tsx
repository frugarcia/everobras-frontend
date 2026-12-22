import {useNavigate, useParams} from "react-router-dom";
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {IconEdit, IconReceipt} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import GoBackTitle from "@/components/GoBackTitle";
import ItemCard from "@/components/ItemCard";
import {ScanLink} from "@/components/AttachmentField";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import Table from "@/components/Table";
import {Card, CardContent} from "@/components/ui/card";
import {usePurchaseNote} from "@/hooks/useQueries";
import {formatQuantity, formatUnitPrice} from "@/lib/amounts";
import PurchaseAssociation from "./PurchaseAssociation";
import type {PurchaseNoteLine, PurchaseNoteRecord} from "./types";

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
  });

const lineColumns: ColumnDef<PurchaseNoteLine, unknown>[] = [
  {
    id: "material",
    header: "Material",
    cell: ({row}) => row.original.material?.name ?? "—",
  },
  {
    id: "service",
    header: "Servicio",
    cell: ({row}) => row.original.service?.name ?? "—",
  },
  {accessorKey: "unitType", header: "Tipo unidad"},
  {
    accessorKey: "quantity",
    header: "Cantidad",
    meta: {headerClassName: "text-right", rowClassName: "text-right"},
    cell: ({row}) => formatQuantity(row.original.quantity),
  },
  {
    id: "price",
    header: "Precio",
    meta: {headerClassName: "text-right", rowClassName: "text-right"},
    cell: ({row}) => formatUnitPrice(row.original.price),
  },
  {
    id: "total",
    header: "Total",
    meta: {headerClassName: "text-right", rowClassName: "text-right font-medium"},
    cell: ({row}) => formatUnitPrice(row.original.quantity * row.original.price),
  },
];

export default function PurchaseNoteDetailPage() {
  const {id = ""} = useParams();
  const navigate = useNavigate();
  const {data, isLoading, error} = usePurchaseNote(id);
  const note = data as PurchaseNoteRecord | undefined;

  const table = useReactTable({
    data: note?.lines ?? [],
    columns: lineColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: false,
    initialState: {pagination: {pageSize: 50}},
  });

  const total =
    note?.lines.reduce((sum, line) => sum + line.quantity * line.price, 0) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <GoBackTitle
          icon={<IconReceipt />}
          title={`Albarán de compra ${note?.number ?? ""}`.trim()}
          subtitle="Detalle del albarán de compra"
        />
        {note ? (
          <ButtonBordered
            label="Editar albarán"
            color="blue-600"
            startContent={<IconEdit />}
            onPress={() => navigate(`/albaranes-compra/${id}/editar`)}
          />
        ) : null}
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {note ? (
          <div className="flex flex-col gap-4">
            <Card>
              <CardContent className="flex flex-col gap-6">
                <PurchaseAssociation note={note.salesDeliveryNote} />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <ItemCard
                    label="Proveedor"
                    value={`${note.supplier.commercialName} (${note.supplier.cif})`}
                  />
                  <ItemCard label="Nº albarán" value={note.number ?? "—"} />
                  <ItemCard
                    label="Fecha"
                    value={new Date(note.date).toLocaleDateString("es-ES")}
                  />
                  <ItemCard
                    label="Escaneo"
                    value={
                      note.attachmentKey ? (
                        <ScanLink
                          fileKey={note.attachmentKey}
                          fileName={note.attachmentName ?? "Escaneo"}
                        />
                      ) : (
                        "—"
                      )
                    }
                  />
                  <ItemCard
                    label="Creado"
                    value={`${formatDateTime(note.createdAt)}${note.createdBy ? ` · ${note.createdBy.name}` : ""}`}
                  />
                  <ItemCard
                    label="Última modificación"
                    value={`${formatDateTime(note.updatedAt)}${note.updatedBy ? ` · ${note.updatedBy.name}` : ""}`}
                  />
                </div>
              </CardContent>
            </Card>
            <Table title="Líneas del albarán de compra" config={table} />
            <div className="flex justify-end">
              <ItemCard
                className="min-w-48 text-right"
                label="Total albarán de compra"
                value={<span className="text-lg">{formatUnitPrice(total)}</span>}
              />
            </div>
          </div>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
