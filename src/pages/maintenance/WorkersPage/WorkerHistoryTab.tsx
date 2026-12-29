import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconEye} from "@tabler/icons-react";
import ItemCard from "@/components/ItemCard";
import LinkTable from "@/components/LinkTable";
import Notice from "@/components/Notice";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {Button} from "@/components/ui/app-button";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {useProjects} from "@/hooks/useQueries";
import {useWorkerHistory} from "@/hooks/useWorkerQueries";
import {formatHours} from "@/lib/amounts";
import {formatDay, formatMonth, todayISO} from "@/lib/dates";
import type {HoursRow, WorkerHistory} from "@/lib/workers";

type PeriodRow = HoursRow & {period: string};
type Grouping = "byDay" | "byMonth" | "byYear";

const GROUPINGS: {value: Grouping; label: string}[] = [
  {value: "byDay", label: "Día"},
  {value: "byMonth", label: "Mes"},
  {value: "byYear", label: "Año"},
];

const formatPeriod: Record<Grouping, (period: string) => string> = {
  byDay: formatDay,
  byMonth: formatMonth,
  byYear: (period) => period,
};

/** Columnas comunes a cualquier tabla de horas. */
const hoursColumns = <T extends HoursRow>(): ColumnDef<T, unknown>[] => [
  {id: "worked", header: "Trabajadas", cell: ({row}) => formatHours(row.original.worked)},
  {id: "billable", header: "Facturables", cell: ({row}) => formatHours(row.original.billable)},
  {id: "parts", header: "Partes", cell: ({row}) => row.original.parts},
];

const projectColumns: ColumnDef<WorkerHistory["byProject"][number], unknown>[] = [
  {
    id: "project",
    header: "Obra",
    cell: ({row}) => row.original.project?.name ?? "—",
  },
  {
    id: "customer",
    header: "Cliente",
    cell: ({row}) => row.original.project?.customer.name ?? "—",
  },
  ...hoursColumns<WorkerHistory["byProject"][number]>(),
];

const vehicleColumns: ColumnDef<WorkerHistory["vehicles"][number], unknown>[] = [
  {accessorKey: "label", header: "Máquina o vehículo"},
  {accessorKey: "parts", header: "Partes"},
  {accessorKey: "notes", header: "Albaranes"},
  {id: "lastDate", header: "Último uso", cell: ({row}) => formatDay(row.original.lastDate)},
];

const partColumns: ColumnDef<WorkerHistory["parts"][number], unknown>[] = [
  {
    id: "actions",
    header: "Acciones",
    meta: {headerClassName: "w-20 text-center"},
    cell: ({row}) => (
      <div className="flex justify-center">
        <LinkTable
          to={`/partes-internos/${row.original.id}`}
          tooltip="Ver parte"
          icon={<IconEye size={20} className="stroke-green-600" />}
        />
      </div>
    ),
  },
  {id: "date", header: "Fecha", cell: ({row}) => formatDay(row.original.date)},
  {id: "number", header: "Nº parte", cell: ({row}) => row.original.number ?? "—"},
  {
    id: "type",
    header: "Tipo",
    cell: ({row}) => (row.original.type === "MAQUINARIA" ? "Maquinaria" : "Camiones"),
  },
  {
    id: "projects",
    header: "Obras",
    meta: {rowClassName: "min-w-48 whitespace-normal"},
    cell: ({row}) => row.original.projects.join(", "),
  },
  {
    id: "worked",
    header: "Trabajadas",
    cell: ({row}) => (row.original.hasHours ? formatHours(row.original.worked) : "Sin horas"),
  },
  {
    id: "billable",
    header: "Facturables",
    cell: ({row}) => (row.original.hasHours ? formatHours(row.original.billable) : "—"),
  },
];

function monthRange(offset: number) {
  const now = new Date();
  return {
    from: todayISO(new Date(now.getFullYear(), now.getMonth() + offset, 1)),
    to: todayISO(new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)),
  };
}

const PRESETS: {label: string; range: () => {from: string; to: string}}[] = [
  {label: "Este mes", range: () => monthRange(0)},
  {label: "Mes anterior", range: () => monthRange(-1)},
  {
    label: "Este año",
    range: () => {
      const year = new Date().getFullYear();
      return {from: `${year}-01-01`, to: `${year}-12-31`};
    },
  },
  {label: "Todo", range: () => ({from: "", to: ""})},
];

export default function WorkerHistoryTab({workerId}: {workerId: string}) {
  const [filters, setFilters] = useState({...PRESETS[2].range(), projectId: ""});
  const [grouping, setGrouping] = useState<Grouping>("byMonth");
  const {data: projectsResult} = useProjects({limit: 9999});
  const {data, isLoading, error} = useWorkerHistory(workerId, {
    from: filters.from || undefined,
    to: filters.to || undefined,
    projectId: filters.projectId || undefined,
  });
  const withoutHours = data?.parts.filter((part) => !part.hasHours).length ?? 0;

  const periodColumns: ColumnDef<PeriodRow, unknown>[] = [
    {
      id: "period",
      header: "Periodo",
      cell: ({row}) => formatPeriod[grouping](row.original.period),
    },
    ...hoursColumns<PeriodRow>(),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr]">
          <AppInput
            label="Desde"
            type="date"
            value={filters.from}
            onChange={(event) => setFilters({...filters, from: event.target.value})}
          />
          <AppInput
            label="Hasta"
            type="date"
            value={filters.to}
            onChange={(event) => setFilters({...filters, to: event.target.value})}
          />
          <AppCombobox
            label="Obra"
            placeholder="Todas las obras"
            options={(projectsResult?.data ?? []).map(
              (project: {id: string; name: string; customer?: {name: string}}) => ({
                value: project.id,
                label: `${project.name} (${project.customer?.name ?? ""})`,
              }),
            )}
            value={filters.projectId}
            onChange={(projectId) => setFilters({...filters, projectId})}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant="outline"
              onPress={() => setFilters({...filters, ...preset.range()})}
            >
              {preset.label}
            </Button>
          ))}
          {filters.projectId ? (
            <Button
              size="sm"
              variant="outline"
              onPress={() => setFilters({...filters, projectId: ""})}
            >
              Todas las obras
            </Button>
          ) : null}
        </div>
      </div>

      <RenderWhenLoad isLoading={isLoading} error={error}>
        {data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <ItemCard label="Horas trabajadas" value={formatHours(data.total.worked)} />
              <ItemCard label="Horas facturables" value={formatHours(data.total.billable)} />
              <ItemCard label="Partes" value={data.total.parts} />
            </div>
            {withoutHours > 0 ? (
              <Notice>
                {withoutHours === 1
                  ? "Hay 1 parte sin horas: no suma en los totales."
                  : `Hay ${withoutHours} partes sin horas: no suman en los totales.`}
              </Notice>
            ) : null}

            <div className="flex flex-col gap-3">
              <SectionTitle title="Horas por obra" />
              <SimpleTable title="Horas por obra" data={data.byProject} columns={projectColumns} />
            </div>

            <div className="flex flex-col gap-3">
              <SectionTitle title="Horas por periodo">
                {GROUPINGS.map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant={grouping === option.value ? "default" : "outline"}
                    onPress={() => setGrouping(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </SectionTitle>
              <SimpleTable title="Horas por periodo" data={data[grouping]} columns={periodColumns} />
            </div>

            <div className="flex flex-col gap-3">
              <SectionTitle title="Máquinas y vehículos utilizados" />
              <SimpleTable
                title="Máquinas y vehículos utilizados"
                data={data.vehicles}
                columns={vehicleColumns}
              />
            </div>

            <div className="flex flex-col gap-3">
              <SectionTitle title="Partes internos" />
              <SimpleTable title="Partes internos" data={data.parts} columns={partColumns} />
            </div>
          </>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
