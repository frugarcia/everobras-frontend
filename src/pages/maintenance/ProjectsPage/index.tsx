import {useState} from "react";
import {type ColumnDef} from "@tanstack/react-table";
import {IconFileInvoice, IconId} from "@tabler/icons-react";
import CrudPage from "@/components/CrudPage";
import LinkTable from "@/components/LinkTable";
import {useDeleteProject, useProjects} from "@/hooks/useQueries";
import type {Project} from "@/lib/projects";
import ProjectForm from "./ProjectForm";

const columns: ColumnDef<Project, unknown>[] = [
  {accessorKey: "name", header: "Nombre de la obra"},
  {
    id: "customer",
    header: "Cliente",
    cell: ({row}) => row.original.customer?.name ?? "—",
  },
];

export default function ProjectsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const {data: result, isLoading, error} = useProjects({
    page,
    limit: 10,
    search: search || undefined,
  });
  const deleteMutation = useDeleteProject();

  return (
    <CrudPage<Project>
      path="/mantenimiento/obras"
      addLabel="Añadir nueva obra"
      totalLabel="Total obras"
      entityName="obra"
      entityFeminine
      columns={columns}
      data={result?.data ?? []}
      total={result?.total ?? 0}
      page={result?.page ?? page}
      limit={result?.limit ?? 10}
      isLoading={isLoading}
      error={error}
      onPageChange={setPage}
      onSearchChange={(s) => {
        setSearch(s);
        setPage(1);
      }}
      deleteMutation={deleteMutation}
      getId={(item) => item.id}
      getLabel={(item) => item.name}
      renderForm={(item, onClose) => (
        <ProjectForm item={item} onClose={onClose} />
      )}
      renderExtraActions={(item) => (
        <>
          <LinkTable
            to={`/mantenimiento/obras/${item.id}`}
            tooltip="Ver ficha"
            icon={<IconId size={20} className="stroke-green-600" />}
          />
          <LinkTable
            to={`/proformas/nuevo?obra=${item.id}`}
            tooltip="Crear proforma"
            icon={<IconFileInvoice size={20} className="stroke-violet-700" />}
          />
        </>
      )}
    />
  );
}
