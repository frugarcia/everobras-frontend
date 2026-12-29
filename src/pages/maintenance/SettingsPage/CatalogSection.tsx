import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconEdit, IconPlus, IconTrash} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {CatalogOptionForm} from "@/components/CatalogFields";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {useCatalog, useDeleteCatalogOption} from "@/hooks/useWorkerQueries";
import type {CatalogKind, CatalogOption} from "@/lib/workers";

type Row = CatalogOption & {uses: number};

/** Una lista ampliable: funciones, categorías o tipos de contrato. */
export default function CatalogSection({
  kind,
  title,
  description,
  addLabel,
}: {
  kind: CatalogKind;
  title: string;
  description?: string;
  addLabel: string;
}) {
  const {data, isLoading, error} = useCatalog(kind);
  const deleteMutation = useDeleteCatalogOption();
  const confirmDelete = useConfirmDelete();
  // undefined = cerrado, null = nueva
  const [editItem, setEditItem] = useState<Row | null | undefined>(undefined);

  const columns: ColumnDef<Row, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Cambiar nombre"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditItem(row.original)}
          />
          <ButtonTable
            tooltip={row.original.uses > 0 ? "En uso: no se puede eliminar" : "Eliminar"}
            isDisabled={row.original.uses > 0}
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Eliminar opción",
                text: "¿Está seguro que desea eliminar esta opción?",
                description: row.original.name,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {accessorKey: "name", header: "Nombre"},
    {accessorKey: "uses", header: "Operarios"},
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title={title} description={description}>
        <ButtonBordered
          label={addLabel}
          color="green-600"
          startContent={<IconPlus />}
          onPress={() => setEditItem(null)}
        />
      </SectionTitle>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        <SimpleTable title={title} data={data ?? []} columns={columns} />
      </RenderWhenLoad>
      <Modal isOpen={editItem !== undefined} onClose={() => setEditItem(undefined)} size="md">
        <ModalContent>
          {editItem !== undefined ? (
            <CatalogOptionForm
              kind={kind}
              title={editItem ? "Cambiar nombre" : addLabel}
              item={editItem}
              onClose={() => setEditItem(undefined)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
