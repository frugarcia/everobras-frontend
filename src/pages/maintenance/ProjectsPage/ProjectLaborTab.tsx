import {type ColumnDef} from "@tanstack/react-table";
import {IconId} from "@tabler/icons-react";
import ItemCard from "@/components/ItemCard";
import LinkTable from "@/components/LinkTable";
import Notice from "@/components/Notice";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {useProjectLabor, type ProjectLabor} from "@/hooks/useCustomerQueries";
import {formatHours} from "@/lib/amounts";
import {laborCost, workerName} from "@/lib/workers";

const columns: ColumnDef<ProjectLabor["workers"][number], unknown>[] = [
  {
    id: "actions",
    header: "Acciones",
    meta: {headerClassName: "w-20 text-center"},
    cell: ({row}) => (
      <div className="flex justify-center">
        <LinkTable
          to={`/mantenimiento/operarios/${row.original.worker.id}?pestana=historial`}
          tooltip="Ver historial del operario"
          icon={<IconId size={20} className="stroke-green-600" />}
        />
      </div>
    ),
  },
  {
    id: "worker",
    header: "Operario",
    cell: ({row}) => `${workerName(row.original.worker)} (${row.original.worker.code})`,
  },
  {accessorKey: "parts", header: "Partes"},
  {id: "hours", header: "Trabajadas", cell: ({row}) => formatHours(row.original.hours)},
  {
    id: "billableHours",
    header: "Facturables",
    cell: ({row}) => formatHours(row.original.billableHours),
  },
  {id: "cost", header: "Coste", cell: ({row}) => laborCost(row.original)},
];

/** Horas y coste de personal de la obra, calculados de los partes internos. */
export default function ProjectLaborTab({projectId}: {projectId: string}) {
  const {data, isLoading, error} = useProjectLabor(projectId);
  return (
    <div className="flex flex-col gap-4">
      <SectionTitle
        title="Personal"
        description="Según los partes internos y los costes laborales de cada operario."
      />
      <RenderWhenLoad isLoading={isLoading} error={error}>
        {data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <ItemCard label="Horas trabajadas" value={formatHours(data.hours)} />
              <ItemCard label="Horas facturables" value={formatHours(data.billableHours)} />
              <ItemCard label="Coste de personal" value={laborCost(data)} />
            </div>
            {data.unpricedHours > 0 ? (
              <Notice>
                {formatHours(data.unpricedHours)} no están en el coste: falta el coste laboral del
                operario en esos meses.
              </Notice>
            ) : null}
            <SimpleTable title="Personal" data={data.workers} columns={columns} />
          </>
        ) : null}
      </RenderWhenLoad>
    </div>
  );
}
