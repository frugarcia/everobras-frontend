import FileLink from "@/components/FileLink";
import {ModalBody, ModalHeader} from "@/components/Modal";
import {documentsApi} from "@/lib/api";
import {formatAudit, formatDay} from "@/lib/dates";
import type {OwnerDocument} from "@/lib/documents";

/** Todas las versiones de un documento y a qué obras se entregó cada una. */
export default function DocumentVersions({
  title,
  document,
}: {
  title: string;
  document: OwnerDocument;
}) {
  return (
    <>
      <ModalHeader>
        <h3 className="text-lg font-semibold">{title}</h3>
      </ModalHeader>
      <ModalBody>
        {document.versions.map((version, index) => (
          <div key={version.id} className="flex flex-col gap-1 rounded-lg bg-muted p-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">
                Versión {version.number}
                {index === 0 ? " (actual)" : ""}
              </span>
              <FileLink
                fileName={version.fileName}
                load={() => documentsApi.getFile(version.id)}
              />
            </div>
            <span>
              Emisión: {formatDay(version.issueDate)} · Firma: {formatDay(version.signedDate)} ·
              Caducidad: {formatDay(version.expiryDate)}
            </span>
            {version.notes ? <span>{version.notes}</span> : null}
            {version.deliveries.length > 0 ? (
              <span>
                Entregada a:{" "}
                {version.deliveries
                  .map((item) => `${item.project.name} (${formatDay(item.deliveredAt)})`)
                  .join(", ")}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">
              Subida el {formatAudit(version.createdAt, version.createdBy)}
            </span>
          </div>
        ))}
      </ModalBody>
    </>
  );
}
