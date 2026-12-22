import {Tabs} from "@base-ui/react/tabs";
import {useNavigate, useParams} from "react-router-dom";
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {IconEdit, IconFileText, IconList} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import GoBackTitle from "@/components/GoBackTitle";
import ItemCard from "@/components/ItemCard";
import {ScanLink} from "@/components/AttachmentField";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import Table from "@/components/Table";
import {Badge} from "@/components/ui/badge";
import {Card, CardContent} from "@/components/ui/card";
import {useDeliveryNote} from "@/hooks/useQueries";
import {formatQuantity, formatUnitPrice} from "@/lib/amounts";
import {vehicleLabel} from "@/lib/vehicles";

interface DeliveryNoteLine {
  id: string;
  material: {name: string} | null;
  service: {name: string} | null;
  unitType: string;
  quantity: number;
  price: number;
}

interface PurchaseNote {
  id: string;
  number: string | null;
  date: string;
  attachmentKey: string | null;
  attachmentName: string | null;
  supplier: {commercialName: string; legalName: string; cif: string};
  lines: DeliveryNoteLine[];
}

interface DeliveryNote {
  id: string;
  number: string | null;
  date: string;
  signed: boolean;
  attachmentKey: string | null;
  attachmentName: string | null;
  imageUrl: string | null;
  vehicle: {id: string; name: string; plate: string | null} | null;
  vehicleText: string | null;
  worker: {firstName: string; lastName: string} | null;
  supplier: {commercialName: string; cif: string} | null;
  observations: string | null;
  loadingZone: string | null;
  unloadingZone: string | null;
  project: {name: string; customer: {name: string}};
  lines: DeliveryNoteLine[];
  purchaseNotes: PurchaseNote[];
  createdAt: string;
  updatedAt: string;
  createdBy: {id: string; name: string} | null;
  updatedBy: {id: string; name: string} | null;
}

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("es-ES", {
    dateStyle: "short",
    timeStyle: "short",
  });

const lineColumns: ColumnDef<DeliveryNoteLine, unknown>[] = [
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
    meta: {
      headerClassName: "text-right",
      rowClassName: "text-right font-medium",
    },
    cell: ({row}) => formatUnitPrice(row.original.quantity * row.original.price),
  },
];

function PurchaseNoteBlock({note}: {note: PurchaseNote}) {
  const table = useReactTable({
    data: note.lines,
    columns: lineColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: false,
    initialState: {pagination: {pageSize: 50}},
  });
  const total = note.lines.reduce((sum, line) => sum + line.quantity * line.price, 0);

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
      </div>
      <Table title="Líneas del albarán de compra" config={table} />
      <div className="flex justify-end">
        <ItemCard
          className="min-w-48 text-right"
          label="Total albarán de compra"
          value={<span className="text-lg">{formatUnitPrice(total)}</span>}
        />
      </div>
    </div>
  );
}

export default function DeliveryNoteDetailPage() {
  const {id = ""} = useParams();
  const navigate = useNavigate();
  const {data, isLoading, error} = useDeliveryNote(id);
  const note = data as DeliveryNote | undefined;

  const table = useReactTable({
    data: note?.lines ?? [],
    columns: lineColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableSorting: false,
    initialState: {pagination: {pageSize: 50}},
  });

  const total =
    note?.lines.reduce((sum, l) => sum + l.quantity * l.price, 0) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <GoBackTitle
          icon={<IconFileText />}
          title={`Albarán de venta ${note?.number ?? ""}`.trim()}
          subtitle="Detalle del albarán de venta"
        />
        {note ? (
          <ButtonBordered
            label="Editar albarán"
            color="blue-600"
            startContent={<IconEdit />}
            onPress={() => navigate(`/albaranes/${id}/editar`)}
          />
        ) : null}
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {note ? (
          <Tabs.Root defaultValue="venta" className="flex flex-col gap-4">
            <Tabs.List className="inline-flex w-fit gap-1 rounded-lg bg-muted p-1">
              <Tabs.Tab
                value="venta"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none data-active:bg-background data-active:text-foreground data-active:shadow-sm"
              >
                Albarán de venta
              </Tabs.Tab>
              <Tabs.Tab
                value="compra"
                className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none data-active:bg-background data-active:text-foreground data-active:shadow-sm"
              >
                Albaranes de compra
                <span className="rounded-full bg-background px-1.5 text-xs tabular-nums">
                  {note.purchaseNotes.length}
                </span>
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="venta" keepMounted className="flex flex-col gap-4">
            <Card>
              <CardContent>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <ItemCard label="Nº albarán" value={note.number ?? "—"} />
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
                    label="Fecha"
                    value={new Date(note.date).toLocaleDateString("es-ES")}
                  />
                  <ItemCard
                    label="Firmado"
                    value={
                      <Badge variant={note.signed ? "success" : "warning"}>
                        {note.signed ? "Sí" : "No"}
                      </Badge>
                    }
                  />
                  <ItemCard
                    label="Cliente"
                    value={note.project?.customer?.name ?? "—"}
                  />
                  <ItemCard label="Obra" value={note.project?.name ?? "—"} />
                  {note.supplier ? (
                    <>
                      <ItemCard
                        label="Empresa subcontratada"
                        value={`${note.supplier.commercialName} (${note.supplier.cif})`}
                      />
                      <ItemCard
                        label="Matrícula"
                        value={note.vehicleText?.trim() || "—"}
                      />
                    </>
                  ) : (
                    <>
                      <ItemCard
                        label="Operario"
                        value={`${note.worker?.firstName ?? ""} ${note.worker?.lastName ?? ""}`.trim()}
                      />
                      <ItemCard
                        label="Vehículo"
                        value={
                          note.vehicle
                            ? vehicleLabel(note.vehicle)
                            : (note.vehicleText ?? "—")
                        }
                      />
                    </>
                  )}
                  <ItemCard label="Zona de carga" value={note.loadingZone?.trim() || "—"} />
                  <ItemCard
                    label="Zona de descarga"
                    value={note.unloadingZone?.trim() || "—"}
                  />
                  <ItemCard
                    className="md:col-span-2 lg:col-span-3"
                    label="Observaciones"
                    value={
                      <span className="font-normal whitespace-pre-wrap">
                        {note.observations?.trim() || "—"}
                      </span>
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

            <div className="flex items-center gap-2">
              <IconList size={20} className="text-muted-foreground" />
              <h3 className="text-lg font-semibold">Líneas del albarán</h3>
            </div>
            <Table title="Líneas del albarán" config={table} />
            <div className="flex justify-end">
              <ItemCard
                className="min-w-48 text-right"
                label="Total albarán de venta"
                value={<span className="text-lg">{formatUnitPrice(total)}</span>}
              />
            </div>
            </Tabs.Panel>
            <Tabs.Panel value="compra" keepMounted className="flex flex-col gap-3">
              {note.purchaseNotes.length > 0 ? (
                note.purchaseNotes.map((purchase) => (
                  <PurchaseNoteBlock key={purchase.id} note={purchase} />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay albaranes de compra.
                </p>
              )}
            </Tabs.Panel>
          </Tabs.Root>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
