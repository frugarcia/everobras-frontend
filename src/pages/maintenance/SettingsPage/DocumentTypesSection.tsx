import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconEdit, IconFileText, IconPlus, IconTrash} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {CheckField} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {AppInput} from "@/components/ui/app-input";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {
  useDeleteDocumentType,
  useDocumentTypes,
  useSaveDocumentType,
} from "@/hooks/useDocumentQueries";
import type {DocumentScope, DocumentType} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

type Row = DocumentType & {uses: number};

/** "30, 15, 7" → [30, 15, 7]; `null` si algo no es un número de días. */
function parseDays(value: string) {
  const parts = value.split(/[\s,;]+/).filter(Boolean);
  const days = parts.map(Number);
  return days.every((day) => Number.isInteger(day) && day >= 1 && day <= 365) ? days : null;
}

function DocumentTypeForm({
  scope,
  item,
  onClose,
}: {
  scope: DocumentScope;
  item: Row | null;
  onClose: () => void;
}) {
  const isWorker = scope === "WORKER";
  const [name, setName] = useState(item?.name ?? "");
  const [cae, setCae] = useState(item?.cae ?? isWorker);
  const [labor, setLabor] = useState(item?.labor ?? false);
  const [required, setRequired] = useState(item?.required ?? false);
  const [warnDays, setWarnDays] = useState((item?.warnDays ?? [30, 15, 7]).join(", "));
  const saveMutation = useSaveDocumentType();

  async function submit() {
    const days = parseDays(warnDays);
    if (!name.trim()) {
      toast.error("El nombre es obligatorio");
      return;
    }
    if (isWorker && !cae && !labor) {
      toast.error("Marca al menos una pestaña: CAE o laboral");
      return;
    }
    if (!days) {
      toast.error("Los avisos son números de días entre 1 y 365, separados por comas");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        id: item?.id,
        data: {scope, name: name.trim(), cae, labor, required, warnDays: days},
      });
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el tipo de documento"));
    }
  }

  return (
    <FormModal
      title={item ? "Editar tipo de documento" : "Nuevo tipo de documento"}
      icon={<IconFileText size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <AppInput
        label="Nombre"
        isRequired
        maxLength={150}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {isWorker ? (
        <div className="flex flex-col gap-3">
          <CheckField label="Se ve en Documentación CAE" checked={cae} onChange={setCae} />
          <CheckField
            label="Se ve en Documentación laboral"
            description="Con las dos marcadas, el mismo documento sale en ambas pestañas sin duplicarlo."
            checked={labor}
            onChange={setLabor}
          />
        </div>
      ) : null}
      <CheckField
        label="Obligatorio"
        description="Mientras falte, sale como pendiente."
        checked={required}
        onChange={setRequired}
      />
      <AppInput
        label="Avisar estos días antes de que caduque"
        description="Separados por comas"
        value={warnDays}
        onChange={(event) => setWarnDays(event.target.value)}
      />
    </FormModal>
  );
}

export default function DocumentTypesSection({
  scope,
  title,
}: {
  scope: DocumentScope;
  title: string;
}) {
  const {data, isLoading, error} = useDocumentTypes(scope);
  const deleteMutation = useDeleteDocumentType();
  const confirmDelete = useConfirmDelete();
  // undefined = cerrado, null = nuevo
  const [editItem, setEditItem] = useState<Row | null | undefined>(undefined);

  const columns: ColumnDef<Row, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-24 text-center"},
      cell: ({row}) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonTable
            tooltip="Editar"
            icon={<IconEdit size={20} className="stroke-blue-700" />}
            onClick={() => setEditItem(row.original)}
          />
          <ButtonTable
            tooltip={row.original.uses > 0 ? "En uso: no se puede eliminar" : "Eliminar"}
            isDisabled={row.original.uses > 0}
            icon={<IconTrash size={20} className="stroke-red-600" />}
            onClick={() =>
              confirmDelete({
                title: "Eliminar tipo de documento",
                text: "¿Está seguro que desea eliminar este tipo de documento?",
                description: row.original.name,
                onConfirm: () => deleteMutation.mutateAsync(row.original.id),
              })
            }
          />
        </div>
      ),
    },
    {accessorKey: "name", header: "Nombre"},
    ...(scope === "WORKER"
      ? [
          {
            id: "tabs",
            header: "Pestañas",
            cell: ({row}) =>
              [row.original.cae ? "CAE" : "", row.original.labor ? "Laboral" : ""]
                .filter(Boolean)
                .join(" y "),
          } satisfies ColumnDef<Row, unknown>,
        ]
      : []),
    {
      id: "required",
      header: "Obligatorio",
      cell: ({row}) => (row.original.required ? "Sí" : "No"),
    },
    {
      id: "warnDays",
      header: "Avisos (días antes)",
      cell: ({row}) => row.original.warnDays.join(", ") || "Sin aviso",
    },
    {accessorKey: "uses", header: "Documentos"},
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title={title}>
        <ButtonBordered
          label="Añadir tipo de documento"
          color="green-600"
          startContent={<IconPlus />}
          onPress={() => setEditItem(null)}
        />
      </SectionTitle>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        <SimpleTable title={title} data={data ?? []} columns={columns} />
      </RenderWhenLoad>
      <Modal isOpen={editItem !== undefined} onClose={() => setEditItem(undefined)} size="lg">
        <ModalContent>
          {editItem !== undefined ? (
            <DocumentTypeForm
              scope={scope}
              item={editItem}
              onClose={() => setEditItem(undefined)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
