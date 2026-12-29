import {type ColumnDef} from "@tanstack/react-table";
import {IconEye} from "@tabler/icons-react";
import LinkTable from "@/components/LinkTable";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import SimpleTable from "@/components/SimpleTable";
import {Badge} from "@/components/ui/badge";
import {useDeliveryNotes, useInternalParts, useProformas} from "@/hooks/useQueries";
import {formatEuros} from "@/lib/amounts";
import {formatDay} from "@/lib/dates";
import {proformaTotals} from "@/pages/proformas/money";

interface NoteRow {
  id: string;
  number: string | null;
  date: string;
  signed: boolean;
  project: {name: string} | null;
}

interface ProformaRow {
  id: string;
  number: string;
  date: string;
  periodLabel: string;
  vatRate: number;
  project: {name: string};
  lines: {quantity: number; unitPrice: number}[];
}

interface PartRow {
  id: string;
  number: string | null;
  date: string;
  type: "MAQUINARIA" | "CAMIONES";
  project: {name: string};
  worker: {firstName: string; lastName: string};
}

/** Columna con el enlace a la ficha del registro. */
const linkColumn = <T extends {id: string}>(path: string): ColumnDef<T, unknown> => ({
  id: "actions",
  header: "Acciones",
  meta: {headerClassName: "w-20 text-center"},
  cell: ({row}) => (
    <div className="flex justify-center">
      <LinkTable
        to={`${path}/${row.original.id}`}
        tooltip="Ver detalle"
        icon={<IconEye size={20} className="stroke-green-600" />}
      />
    </div>
  ),
});

const noteColumns: ColumnDef<NoteRow, unknown>[] = [
  linkColumn("/albaranes"),
  {id: "number", header: "Nº albarán", cell: ({row}) => row.original.number ?? "—"},
  {id: "date", header: "Fecha", cell: ({row}) => formatDay(row.original.date)},
  {id: "project", header: "Obra", cell: ({row}) => row.original.project?.name ?? "—"},
  {
    id: "signed",
    header: "Firmado",
    cell: ({row}) => (
      <Badge variant={row.original.signed ? "success" : "warning"}>
        {row.original.signed ? "Sí" : "No"}
      </Badge>
    ),
  },
];

const proformaColumns: ColumnDef<ProformaRow, unknown>[] = [
  linkColumn("/proformas"),
  {accessorKey: "number", header: "Nº proforma"},
  {id: "date", header: "Fecha", cell: ({row}) => formatDay(row.original.date)},
  {accessorKey: "periodLabel", header: "Periodo"},
  {id: "project", header: "Obra", cell: ({row}) => row.original.project.name},
  {
    id: "total",
    header: "Total",
    cell: ({row}) => formatEuros(proformaTotals(row.original.lines, row.original.vatRate).total),
  },
];

const partColumns: ColumnDef<PartRow, unknown>[] = [
  linkColumn("/partes-internos"),
  {id: "number", header: "Nº parte", cell: ({row}) => row.original.number ?? "—"},
  {id: "date", header: "Fecha", cell: ({row}) => formatDay(row.original.date)},
  {
    id: "type",
    header: "Tipo",
    cell: ({row}) => (row.original.type === "MAQUINARIA" ? "Maquinaria" : "Camiones"),
  },
  {id: "project", header: "Obra", cell: ({row}) => row.original.project.name},
  {
    id: "worker",
    header: "Operario",
    cell: ({row}) => `${row.original.worker.firstName} ${row.original.worker.lastName}`,
  },
];

/** Albaranes, proformas y partes de un cliente o de una obra. */
export default function WorkRecords({
  filter,
}: {
  filter: {customerId: string} | {projectId: string};
}) {
  const notes = useDeliveryNotes(filter);
  const proformas = useProformas(filter);
  const parts = useInternalParts(filter);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SectionTitle title="Albaranes de venta" />
        <RenderWhenLoad isLoading={notes.isLoading} error={notes.error}>
          <SimpleTable
            title="Albaranes de venta"
            data={(notes.data ?? []) as NoteRow[]}
            columns={noteColumns}
            pageSize={10}
          />
        </RenderWhenLoad>
      </div>
      <div className="flex flex-col gap-3">
        <SectionTitle title="Proformas" />
        <RenderWhenLoad isLoading={proformas.isLoading} error={proformas.error}>
          <SimpleTable
            title="Proformas"
            data={(proformas.data ?? []) as ProformaRow[]}
            columns={proformaColumns}
            pageSize={10}
          />
        </RenderWhenLoad>
      </div>
      <div className="flex flex-col gap-3">
        <SectionTitle title="Partes internos" />
        <RenderWhenLoad isLoading={parts.isLoading} error={parts.error}>
          <SimpleTable
            title="Partes internos"
            data={(parts.data ?? []) as PartRow[]}
            columns={partColumns}
            pageSize={10}
          />
        </RenderWhenLoad>
      </div>
    </div>
  );
}
