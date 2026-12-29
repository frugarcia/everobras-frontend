import {formatHours} from "@/lib/amounts";
import {todayISO} from "@/lib/dates";
import {cn} from "@/lib/utils";
import {ABSENCE_LABEL, type AbsenceType, type WorkerYear} from "@/lib/workers";

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const ABSENCE_CLASS: Record<AbsenceType, string> = {
  VACACIONES: "bg-sky-200 text-sky-900",
  PERMISO: "bg-violet-200 text-violet-900",
  AUSENCIA: "bg-amber-200 text-amber-900",
  BAJA: "bg-red-200 text-red-900",
};
const WORKED_CLASS = "bg-emerald-200 text-emerald-900";

function monthDays(year: number, month: number) {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({length: count}, (_, index) => todayISO(new Date(year, month, index + 1)));
}

/** Calendario del año: ausencias y días con horas en algún parte. */
export default function WorkerCalendar({data}: {data: WorkerYear}) {
  const hours = new Map(data.workedDays.map((day) => [day.date, day.hours]));
  const today = todayISO();

  function absenceOn(date: string) {
    return data.absences.find(
      (absence) =>
        absence.startDate.slice(0, 10) <= date &&
        // Una baja abierta llega hasta hoy.
        (absence.endDate?.slice(0, 10) ?? today) >= date,
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4 text-sm">
        <LegendItem className={WORKED_CLASS} label="Con parte de trabajo" />
        {(Object.keys(ABSENCE_LABEL) as AbsenceType[]).map((type) => (
          <LegendItem key={type} className={ABSENCE_CLASS[type]} label={ABSENCE_LABEL[type]} />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {MONTHS.map((name, month) => {
          const days = monthDays(data.year, month);
          // Semana de lunes a domingo.
          const offset = (new Date(data.year, month, 1).getDay() + 6) % 7;
          return (
            <div key={name} className="rounded-lg border p-3">
              <h4 className="mb-2 text-sm font-semibold">{name}</h4>
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday} className="text-muted-foreground">
                    {weekday}
                  </span>
                ))}
                {Array.from({length: offset}, (_, index) => (
                  <span key={`empty-${index}`} />
                ))}
                {days.map((date) => {
                  const absence = absenceOn(date);
                  const worked = hours.get(date);
                  const title = [
                    absence ? ABSENCE_LABEL[absence.type] : "",
                    worked == null ? "" : formatHours(worked),
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <span
                      key={date}
                      title={title || undefined}
                      className={cn(
                        "rounded-sm py-0.5",
                        worked != null && WORKED_CLASS,
                        absence && ABSENCE_CLASS[absence.type],
                        // Trabajó un día marcado como ausencia: conviene revisarlo.
                        absence && worked != null && "ring-2 ring-emerald-600",
                        date === today && "font-bold underline",
                      )}
                    >
                      {Number(date.slice(8))}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LegendItem({className, label}: {className: string; label: string}) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn("size-4 rounded-sm", className)} />
      {label}
    </span>
  );
}
