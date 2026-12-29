import {type ColumnDef} from "@tanstack/react-table";
import {IconFileZip, IconTrash} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import FileLink from "@/components/FileLink";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {useDeleteDelivery, useDeliveries} from "@/hooks/useDocumentQueries";
import {useDownloadZip} from "@/hooks/useDownloadZip";
import {documentsApi} from "@/lib/api";
import {formatDay} from "@/lib/dates";
import {ownerName, type DocumentDelivery} from "@/lib/documents";

export default function ProjectDeliveriesTab({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const {data, isLoading, error} = useDeliveries(projectId);
  const deleteMutation = useDeleteDelivery();
  const confirmDelete = useConfirmDelete();
  const {download, isPending} = useDownloadZip();
  const deliveries = data ?? [];

  const columns: ColumnDef<DocumentDelivery, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-20 text-center"},
      cell: ({row}) => (
        <div className="flex justify-center">
          <ButtonTable
            tooltip="Quitar entrega"
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Quitar entrega",
                text: "¿Está seguro que desea quitar esta entrega? El documento no se borra.",
                description: `${row.original.version.document.type.name} · ${ownerName(row.original.version.document)}`,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {id: "deliveredAt", header: "Entregado", cell: ({row}) => formatDay(row.original.deliveredAt)},
    {id: "owner", header: "De", cell: ({row}) => ownerName(row.original.version.document)},
    {
      id: "type",
      header: "Documento",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) =>
        [row.original.version.document.type.name, row.original.version.document.title]
          .filter(Boolean)
          .join(" · "),
    },
    {
      id: "file",
      header: "Versión entregada",
      meta: {rowClassName: "max-w-64"},
      cell: ({row}) => (
        <div className="flex min-w-0 flex-col">
          <FileLink
            fileName={row.original.version.fileName}
            load={() => documentsApi.getFile(row.original.version.id)}
          />
          <span className="text-xs text-muted-foreground">
            Versión {row.original.version.number}
          </span>
        </div>
      ),
    },
    {
      id: "expiryDate",
      header: "Caducidad",
      cell: ({row}) => formatDay(row.original.version.expiryDate),
    },
    {
      id: "notes",
      header: "Observaciones",
      meta: {rowClassName: "min-w-48 whitespace-normal"},
      cell: ({row}) => row.original.notes || "—",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle
        title="Documentación entregada"
        description="Se anota desde la documentación del operario o del cliente, con «Entregar a obra»."
      >
        <ButtonBordered
          label="Descargar ZIP"
          color="blue-600"
          startContent={<IconFileZip />}
          isDisabled={deliveries.length === 0 || isPending}
          isLoading={isPending}
          onPress={() => void download({projectId}, `Documentación ${projectName}.zip`)}
        />
      </SectionTitle>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        <SimpleTable title="Documentación entregada" data={deliveries} columns={columns} />
      </RenderWhenLoad>
    </div>
  );
}
