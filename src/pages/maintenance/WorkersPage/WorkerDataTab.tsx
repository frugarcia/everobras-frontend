import ItemCard from "@/components/ItemCard";
import SectionTitle from "@/components/SectionTitle";
import {Card, CardContent} from "@/components/ui/card";
import {formatAudit, formatDay} from "@/lib/dates";
import {WORKDAY_LABEL, type WorkerDetail} from "@/lib/workers";

export default function WorkerDataTab({worker}: {worker: WorkerDetail}) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ItemCard label="Código" value={worker.code} />
            <ItemCard label="Nombre" value={worker.firstName} />
            <ItemCard label="Apellidos" value={worker.lastName} />
            <ItemCard label="DNI/NIE" value={worker.dni} />
            <ItemCard label="Teléfono móvil" value={worker.phone || "—"} />
            <ItemCard label="Correo electrónico" value={worker.email || "—"} />
            <ItemCard label="Categoría profesional" value={worker.category?.name ?? "—"} />
            <ItemCard
              label="Funciones habituales"
              value={worker.functions.map((option) => option.name).join(", ") || "—"}
            />
            <ItemCard label="Fecha de incorporación" value={formatDay(worker.hireDate)} />
            <ItemCard label="Tipo de contrato" value={worker.contractType?.name ?? "—"} />
            <ItemCard
              label="Jornada"
              value={worker.workday ? WORKDAY_LABEL[worker.workday] : "—"}
            />
            {worker.active ? null : (
              <ItemCard label="Fecha de baja" value={formatDay(worker.terminationDate)} />
            )}
          </div>
          {worker.notes ? (
            <ItemCard
              label="Observaciones profesionales"
              value={<span className="whitespace-pre-wrap">{worker.notes}</span>}
            />
          ) : null}
          <p className="text-xs text-muted-foreground">
            La función no sustituye la autorización, el permiso o la formación exigibles.
          </p>
        </CardContent>
      </Card>

      {worker.statusEvents.length > 0 ? (
        <div className="flex flex-col gap-3">
          <SectionTitle title="Bajas y reincorporaciones" />
          <ul className="flex flex-col gap-1 text-sm">
            {worker.statusEvents.map((event) => (
              <li key={event.id}>
                <span className="font-medium">{formatDay(event.date)}</span> ·{" "}
                {event.active ? "Reincorporación" : "Baja"}
                {event.createdBy ? (
                  <span className="text-muted-foreground"> · {event.createdBy.name}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Creado: {formatAudit(worker.createdAt, worker.createdBy)} · Última modificación:{" "}
        {formatAudit(worker.updatedAt, worker.updatedBy)}
      </p>
    </div>
  );
}
