import {useMemo, useState} from "react";
import {useNavigate} from "react-router-dom";
import {IconCancel, IconCurrencyEuro, IconDeviceFloppy} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import GoBackTitle from "@/components/GoBackTitle";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {Card, CardContent, CardFooter} from "@/components/ui/card";
import {
  useDeliveryNotes,
  useProjects,
  useSetProjectPrices,
} from "@/hooks/useQueries";
import {useRateSuggestions} from "@/hooks/useCustomerQueries";
import {formatUnitPrice} from "@/lib/amounts";
import {RATE_LEVEL_LABEL} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";
import ProjectForm from "@/pages/maintenance/ProjectsPage/ProjectForm";

interface SalesLine {
  materialId: string | null;
  serviceId: string | null;
  unitType: string;
  price: number;
  material: {name: string} | null;
  service: {name: string} | null;
}

interface SalesNote {
  id: string;
  lines: SalesLine[];
}

interface PriceGroup {
  key: string;
  materialId: string | null;
  serviceId: string | null;
  materialName: string;
  serviceName: string;
  unitType: string;
  noteCount: number;
}

function groupKey(line: SalesLine) {
  return `${line.materialId ?? ""}|${line.serviceId ?? ""}|${line.unitType}`;
}

export default function SetPricesPage() {
  const navigate = useNavigate();
  const [projectId, setProjectId] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const {data: projectsResult} = useProjects({limit: 9999});
  const {data: notes = [], isLoading} = useDeliveryNotes(
    {projectId},
    Boolean(projectId),
  );
  const saveMutation = useSetProjectPrices();

  const projectOptions = (projectsResult?.data ?? []).map(
    (project: {id: string; name: string; customer?: {name: string}}) => ({
      value: project.id,
      label: `${project.name} (${project.customer?.name ?? ""})`,
    }),
  );

  const groups = useMemo(() => {
    const byKey = new Map<string, PriceGroup & {noteIds: Set<string>}>();
    for (const note of notes as SalesNote[]) {
      for (const line of note.lines ?? []) {
        if (Number(line.price) !== 0) continue;
        const key = groupKey(line);
        const current = byKey.get(key) ?? {
          key,
          materialId: line.materialId,
          serviceId: line.serviceId,
          materialName: line.material?.name ?? "—",
          serviceName: line.service?.name ?? "—",
          unitType: line.unitType,
          noteCount: 0,
          noteIds: new Set<string>(),
        };
        current.noteIds.add(note.id);
        current.noteCount = current.noteIds.size;
        byKey.set(key, current);
      }
    }
    return [...byKey.values()].sort((a, b) =>
      `${a.materialName}${a.serviceName}`.localeCompare(
        `${b.materialName}${b.serviceName}`,
        "es",
      ),
    );
  }, [notes]);

  const {data: suggestions = []} = useRateSuggestions(
    projectId,
    null,
    groups.map(({materialId, serviceId, unitType}) => ({materialId, serviceId, unitType})),
  );

  /** Rellena los que están vacíos; no se guarda hasta pulsar «Guardar precios». */
  const fillSuggested = () =>
    setPrices((current) => {
      const next = {...current};
      groups.forEach((group, index) => {
        const suggestion = suggestions[index];
        if (suggestion && !next[group.key]) next[group.key] = String(suggestion.price);
      });
      return next;
    });

  const changeProject = (next: string) => {
    setProjectId(next);
    setPrices({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = groups.flatMap((group) => {
      const value = Number(prices[group.key]);
      if (!Number.isFinite(value) || value <= 0) return [];
      return [
        {
          materialId: group.materialId,
          serviceId: group.serviceId,
          unitType: group.unitType,
          price: value,
        },
      ];
    });
    if (payload.length === 0) {
      toast.error("Indica al menos un precio");
      return;
    }
    try {
      const result = (await saveMutation.mutateAsync({
        projectId,
        prices: payload,
      })) as {updated: number};
      toast.success(
        `Precios actualizados en ${result.updated} línea${result.updated === 1 ? "" : "s"}`,
      );
      setPrices({});
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al establecer los precios"));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <GoBackTitle
        icon={<IconCurrencyEuro />}
        title="Establecer precios"
        subtitle="Precios de venta que están a cero en la obra"
      />
      <form noValidate onSubmit={handleSubmit}>
        <Card className="p-4">
          <CardContent className="flex flex-col gap-6">
            <div className="max-w-xl">
              <AppCombobox
                label="Obra"
                isRequired
                placeholder="Seleccionar obra"
                options={projectOptions}
                value={projectId}
                onChange={changeProject}
                createLabel="Añadir nueva obra"
                renderCreateForm={(close) => (
                  <ProjectForm item={null} onClose={close} onCreated={changeProject} />
                )}
              />
            </div>
            {!projectId ? (
              <p className="text-sm text-muted-foreground">
                Elige una obra para ver los precios pendientes.
              </p>
            ) : isLoading ? (
              <p className="text-sm text-muted-foreground">Cargando albaranes…</p>
            ) : groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Esta obra no tiene líneas de venta con precio a cero.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {suggestions.some(Boolean) ? (
                  <ButtonBordered
                    label="Usar los precios de tarifa"
                    color="blue-600"
                    className="w-fit"
                    startContent={<IconCurrencyEuro />}
                    onPress={fillSuggested}
                  />
                ) : null}
                {groups.map((group, index) => (
                  <div
                    key={group.key}
                    className="grid items-end gap-3 rounded-lg bg-muted p-3 sm:grid-cols-[1fr_1fr_8rem_7rem_13rem]"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium">Material</span>
                      <span className="text-sm">{group.materialName}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium">Servicio</span>
                      <span className="text-sm">{group.serviceName}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium">Tipo unidad</span>
                      <span className="text-sm">{group.unitType}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium">Albaranes</span>
                      <span className="text-sm">{group.noteCount}</span>
                    </div>
                    <AppInput
                      label="Precio (€)"
                      description={
                        suggestions[index]
                          ? `Tarifa: ${formatUnitPrice(suggestions[index].price)} (${RATE_LEVEL_LABEL[suggestions[index].level]})`
                          : undefined
                      }
                      type="number"
                      min="0"
                      step="0.001"
                      className="bg-background"
                      value={prices[group.key] ?? ""}
                      onChange={(e) =>
                        setPrices((current) => ({
                          ...current,
                          [group.key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter>
            <div className="flex w-full justify-end gap-4">
              <ButtonBordered
                label="Cancelar"
                color="red-600"
                startContent={<IconCancel />}
                onPress={() => navigate("/albaranes")}
                isDisabled={saveMutation.isPending}
              />
              <ButtonBordered
                label="Guardar precios"
                color="green-600"
                type="submit"
                startContent={<IconDeviceFloppy />}
                isLoading={saveMutation.isPending}
                isDisabled={saveMutation.isPending || !projectId || groups.length === 0}
              />
            </div>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
