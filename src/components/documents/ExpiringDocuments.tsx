import {useState} from "react";
import {Link} from "react-router-dom";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/app-button";
import {Card, CardContent} from "@/components/ui/card";
import {useDocumentAlerts} from "@/hooks/useDocumentQueries";
import {formatDay} from "@/lib/dates";
import {DOCUMENT_STATUS, daysLeftText, ownerName, type DocumentAlert} from "@/lib/documents";
import {getErrorMessage} from "@/lib/errors";

const VISIBLE = 6;

const alertPath = (alert: DocumentAlert) =>
  alert.worker
    ? `/mantenimiento/operarios/${alert.worker.id}?pestana=${alert.type.cae ? "cae" : "laboral"}`
    : `/mantenimiento/clientes/${alert.customer?.id}?pestana=documentacion`;

/** Documentos caducados o a punto de caducar, los más urgentes primero. */
export default function ExpiringDocuments() {
  const {data, isLoading, error} = useDocumentAlerts();
  const [showAll, setShowAll] = useState(false);
  const alerts = data ?? [];
  const visible = showAll ? alerts : alerts.slice(0, VISIBLE);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-muted-foreground">
        Documentación por renovar{alerts.length > 0 ? ` (${alerts.length})` : ""}
      </h2>
      <Card>
        <CardContent className="flex flex-col gap-2">
          {error ? (
            <p className="text-sm text-destructive">
              {getErrorMessage(error, "Error al cargar los avisos")}
            </p>
          ) : null}
          {!isLoading && !error && alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay documentos caducados ni próximos a caducar.
            </p>
          ) : null}
          {visible.map((alert) => (
            <Link
              key={alert.id}
              to={alertPath(alert)}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              <Badge variant={DOCUMENT_STATUS[alert.status].variant}>
                {DOCUMENT_STATUS[alert.status].label}
              </Badge>
              <span className="font-medium">{ownerName(alert)}</span>
              <span>{[alert.type.name, alert.title].filter(Boolean).join(" · ")}</span>
              <span className="text-muted-foreground">
                {formatDay(alert.expiryDate)}, {daysLeftText(alert.daysLeft)}
              </span>
            </Link>
          ))}
          {alerts.length > VISIBLE ? (
            <Button variant="link" className="w-fit" onPress={() => setShowAll(!showAll)}>
              {showAll ? "Ver menos" : `Ver los ${alerts.length}`}
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
