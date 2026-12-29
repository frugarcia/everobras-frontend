import {useState, type ReactNode} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {
  IconBan,
  IconEdit,
  IconFileUpload,
  IconFileZip,
  IconHistory,
  IconRestore,
  IconSend,
  IconTrash,
} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import DeliverForm from "@/components/documents/DeliverForm";
import DocumentEditForm from "@/components/documents/DocumentEditForm";
import DocumentUploadForm from "@/components/documents/DocumentUploadForm";
import DocumentVersions from "@/components/documents/DocumentVersions";
import FileLink from "@/components/FileLink";
import Modal, {ModalContent} from "@/components/Modal";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {Badge} from "@/components/ui/badge";
import {useConfirmDelete} from "@/hooks/useConfirmDelete";
import {useDeleteDocument, useDocuments, useSetNotApplicable} from "@/hooks/useDocumentQueries";
import {useDownloadZip} from "@/hooks/useDownloadZip";
import {documentsApi} from "@/lib/api";
import {formatDay, todayISO} from "@/lib/dates";
import {
  DOCUMENT_STATUS,
  daysLeftText,
  type DocumentGroup,
  type DocumentOwner,
  type DocumentSection,
  type OwnerDocument,
} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

/** Una fila por documento, y una por cada tipo que todavía no tiene ninguno. */
interface DocumentRow {
  group: DocumentGroup;
  document: OwnerDocument | null;
}

type Dialog =
  | {kind: "upload"; typeId?: string; document?: OwnerDocument}
  | {kind: "edit"; document: OwnerDocument}
  | {kind: "versions"; title: string; document: OwnerDocument}
  | {kind: "deliver"};

const rowTitle = ({group, document}: DocumentRow) =>
  [group.name, document?.title].filter(Boolean).join(" · ");

/** Documentación de un operario (por sección) o de un cliente. */
export default function DocumentsPanel({
  owner,
  ownerName,
  section,
  title,
  description,
  notice,
}: {
  owner: DocumentOwner;
  ownerName: string;
  section?: DocumentSection;
  title: string;
  description?: ReactNode;
  notice?: ReactNode;
}) {
  const {data, isLoading, error} = useDocuments(owner);
  const deleteMutation = useDeleteDocument();
  const notApplicableMutation = useSetNotApplicable();
  const confirmDelete = useConfirmDelete();
  const {download, isPending: isDownloading} = useDownloadZip();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const groups = (data ?? []).filter(
    (group) => !section || (section === "CAE" ? group.cae : group.labor),
  );
  const rows = groups.flatMap((group): DocumentRow[] =>
    group.documents.length > 0
      ? group.documents.map((document) => ({group, document}))
      : [{group, document: null}],
  );
  const hasFiles = rows.some((row) => (row.document?.versions.length ?? 0) > 0);

  async function setNotApplicable(typeId: string, notApplicable: boolean) {
    try {
      await notApplicableMutation.mutateAsync({...owner, typeId, notApplicable});
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el cambio"));
    }
  }

  const columns: ColumnDef<DocumentRow, unknown>[] = [
    {
      id: "actions",
      header: "Acciones",
      meta: {headerClassName: "w-40 text-center"},
      cell: ({row}) => {
        const {group, document} = row.original;
        if (document?.notApplicable) {
          return (
            <div className="flex items-center justify-center gap-2">
              <ButtonTable
                tooltip="Vuelve a ser aplicable"
                icon={<IconRestore size={20} className="stroke-blue-700" />}
                onClick={() => void setNotApplicable(group.id, false)}
              />
            </div>
          );
        }
        return (
          <div className="flex items-center justify-center gap-2">
            <ButtonTable
              tooltip={document ? "Subir nueva versión" : "Subir documento"}
              icon={<IconFileUpload size={20} className="stroke-green-600" />}
              onClick={() =>
                setDialog({kind: "upload", typeId: group.id, document: document ?? undefined})
              }
            />
            {document ? (
              <>
                <ButtonTable
                  tooltip="Editar datos"
                  icon={<IconEdit size={20} className="stroke-blue-700" />}
                  onClick={() => setDialog({kind: "edit", document})}
                />
                <ButtonTable
                  tooltip="Versiones y entregas"
                  icon={<IconHistory size={20} className="stroke-violet-700" />}
                  onClick={() =>
                    setDialog({kind: "versions", title: rowTitle(row.original), document})
                  }
                />
                <ButtonTable
                  tooltip="Eliminar"
                  icon={<IconTrash size={20} className="stroke-red-600" />}
                  onClick={() =>
                    confirmDelete({
                      title: "Eliminar documento",
                      text: "¿Está seguro que desea eliminar este documento y todas sus versiones?",
                      description: rowTitle(row.original),
                      onConfirm: () => deleteMutation.mutateAsync(document.id),
                    })
                  }
                />
              </>
            ) : (
              <ButtonTable
                tooltip="Marcar como no aplicable"
                icon={<IconBan size={20} className="stroke-orange-600" />}
                onClick={() => void setNotApplicable(group.id, true)}
              />
            )}
          </div>
        );
      },
    },
    {
      id: "document",
      header: "Documento",
      meta: {rowClassName: "min-w-56 whitespace-normal"},
      cell: ({row}) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.group.name}</span>
          {row.original.document?.title ? (
            <span className="text-xs text-muted-foreground">{row.original.document.title}</span>
          ) : null}
        </div>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: ({row}) => {
        const status = row.original.document?.status ?? row.original.group.status;
        if (!status) return <span className="text-muted-foreground">Opcional</span>;
        return (
          <div className="flex flex-col gap-1">
            <Badge variant={DOCUMENT_STATUS[status].variant}>{DOCUMENT_STATUS[status].label}</Badge>
            {status === "CADUCADO" || status === "PROXIMO" ? (
              <span className="text-xs text-muted-foreground">
                {daysLeftText(row.original.document?.daysLeft ?? null)}
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "file",
      header: "Archivo",
      meta: {rowClassName: "max-w-64"},
      cell: ({row}) => {
        const version = row.original.document?.versions[0];
        if (!version) return "—";
        return (
          <div className="flex min-w-0 flex-col">
            <FileLink fileName={version.fileName} load={() => documentsApi.getFile(version.id)} />
            {version.number > 1 ? (
              <span className="text-xs text-muted-foreground">Versión {version.number}</span>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "issueDate",
      header: "Emisión",
      cell: ({row}) => formatDay(row.original.document?.versions[0]?.issueDate),
    },
    {
      id: "signedDate",
      header: "Firma",
      cell: ({row}) => formatDay(row.original.document?.versions[0]?.signedDate),
    },
    {
      id: "expiryDate",
      header: "Caducidad",
      cell: ({row}) => formatDay(row.original.document?.versions[0]?.expiryDate),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title={title} description={description}>
        <ButtonBordered
          label="Subir documento"
          color="green-600"
          startContent={<IconFileUpload />}
          onPress={() => setDialog({kind: "upload"})}
        />
        <ButtonBordered
          label="Entregar a obra"
          color="violet-600"
          startContent={<IconSend />}
          isDisabled={!hasFiles}
          onPress={() => setDialog({kind: "deliver"})}
        />
        <ButtonBordered
          label="Descargar ZIP"
          color="blue-600"
          startContent={<IconFileZip />}
          isDisabled={!hasFiles || isDownloading}
          isLoading={isDownloading}
          onPress={() =>
            void download(
              {
                ...(owner.workerId
                  ? {workerIds: [owner.workerId]}
                  : {customerId: owner.customerId}),
                section,
              },
              `${title} ${ownerName} ${todayISO()}.zip`,
            )
          }
        />
      </SectionTitle>
      {notice}
      <RenderWhenLoad isLoading={isLoading} error={error}>
        <SimpleTable title={title} data={rows} columns={columns} pageSize={50} />
      </RenderWhenLoad>

      <Modal isOpen={dialog !== null} onClose={close} size="2xl">
        <ModalContent>
          {dialog?.kind === "upload" ? (
            <DocumentUploadForm
              owner={owner}
              types={groups}
              typeId={dialog.typeId}
              document={dialog.document}
              onClose={close}
            />
          ) : null}
          {dialog?.kind === "edit" ? (
            <DocumentEditForm document={dialog.document} onClose={close} />
          ) : null}
          {dialog?.kind === "versions" ? (
            <DocumentVersions title={dialog.title} document={dialog.document} />
          ) : null}
          {dialog?.kind === "deliver" ? <DeliverForm groups={groups} onClose={close} /> : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
