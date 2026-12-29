import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {Tabs} from "@base-ui/react/tabs";
import {
  IconCancel,
  IconCirclePlus,
  IconDeviceFloppy,
  IconCopy,
  IconEdit,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import GoBackTitle from "@/components/GoBackTitle";
import Loader from "@/components/Loader";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {AppSelect} from "@/components/ui/app-select";
import ProjectForm from "@/pages/maintenance/ProjectsPage/ProjectForm";
import WorkerForm from "@/pages/maintenance/WorkersPage/WorkerForm";
import {VehicleForm} from "@/pages/maintenance/VehiclesPage";
import {vehicleLabel} from "@/lib/vehicles";
import {SupplierForm} from "@/pages/maintenance/SuppliersPage";
import {AttachmentField} from "@/components/AttachmentField";
import {Card, CardContent, CardFooter} from "@/components/ui/card";
import {
  useProjects,
  useWorkers,
  useMaterials,
  useServices,
  useVehicles,
  useSuppliers,
  useDeliveryNote,
  useCreateDeliveryNote,
  useUpdateDeliveryNote,
} from "@/hooks/useQueries";
import {useIsAdmin} from "@/hooks/useAuth";
import {useRateSuggestions} from "@/hooks/useCustomerQueries";
import {getErrorMessage} from "@/lib/errors";
import {workerOptions} from "@/lib/workers";
import DeliveryNoteLines from "./DeliveryNoteLines";
import {
  EMPTY_NOTE_LINE,
  toPayloadLines,
  type NoteLine,
} from "./noteLines";

const SIGNED_OPTIONS = [
  {value: "true", label: "Sí"},
  {value: "false", label: "No"},
];

const EXECUTION_OPTIONS = [
  {value: "propio", label: "Operario propio"},
  {value: "subcontratado", label: "Empresa subcontratada"},
];

interface PurchaseNote {
  supplierId: string;
  number: string;
  date: string;
  attachmentKey: string | null;
  attachmentName: string | null;
  lines: NoteLine[];
  linesLocked: boolean;
}

function emptyPurchaseNote(salesDate: string): PurchaseNote {
  return {
    supplierId: "",
    number: "",
    date: salesDate,
    attachmentKey: null,
    attachmentName: null,
    lines: [{...EMPTY_NOTE_LINE}],
    linesLocked: false,
  };
}

export default function DeliveryNoteFormPage() {
  const {id} = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [number, setNumber] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [signed, setSigned] = useState("false");
  const [projectId, setProjectId] = useState("");
  const [execution, setExecution] = useState("propio");
  const [workerId, setWorkerId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [vehicleText, setVehicleText] = useState("");
  const [observations, setObservations] = useState("");
  const [loadingZone, setLoadingZone] = useState("");
  const [unloadingZone, setUnloadingZone] = useState("");
  const [attachmentKey, setAttachmentKey] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [isManualVehicle, setIsManualVehicle] = useState(false);
  const [lines, setLines] = useState<NoteLine[]>([EMPTY_NOTE_LINE]);
  const [purchaseNotes, setPurchaseNotes] = useState<PurchaseNote[]>([]);
  const [formReady, setFormReady] = useState(!isEdit);

  const {data: projectsResult} = useProjects({limit: 9999});
  const {data: workersResult} = useWorkers({limit: 9999});
  const {data: materialsResult} = useMaterials({limit: 9999});
  const {data: servicesResult} = useServices({limit: 9999});
  const {data: vehiclesResult} = useVehicles({limit: 9999});
  const {data: suppliersResult} = useSuppliers({limit: 9999});
  const {data: existingNote} = useDeliveryNote(id ?? "");
  const isAdmin = useIsAdmin();
  const {data: suggestions} = useRateSuggestions(
    projectId,
    date || null,
    lines.map(({materialId, serviceId, unitType}) => ({materialId, serviceId, unitType})),
  );

  const projectOptions = (projectsResult?.data ?? []).map(
    (p: {id: string; name: string; customer?: {name: string}}) => ({
      value: p.id,
      label: `${p.name} (${p.customer?.name})`,
    }),
  );
  const vehicleOptions = [
    {value: "none", label: "Sin vehículo"},
    ...(vehiclesResult?.data ?? []).map(
      (v: {id: string; name: string; plate: string | null}) => ({
        value: v.id,
        label: vehicleLabel(v),
      }),
    ),
    {value: "__manual__", label: "Escribir manualmente"},
  ];
  const materialOptions = [
    {value: "none", label: "Ninguno"},
    ...(materialsResult?.data ?? []).map((m: {id: string; name: string}) => ({
      value: m.id,
      label: m.name,
    })),
  ];
  const serviceOptions = [
    {value: "none", label: "Ninguno"},
    ...(servicesResult?.data ?? []).map((s: {id: string; name: string}) => ({
      value: s.id,
      label: s.name,
    })),
  ];
  const supplierOptions = (suppliersResult?.data ?? []).map(
    (s: {id: string; commercialName: string; cif: string}) => ({
      value: s.id,
      label: `${s.commercialName} (${s.cif})`,
    }),
  );

  const createMutation = useCreateDeliveryNote();
  const updateMutation = useUpdateDeliveryNote();
  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (isEdit && existingNote) {
      const note = existingNote as {
        number: string | null;
        date: string;
        signed: boolean;
        projectId: string;
        workerId: string | null;
        supplierId: string | null;
        vehicleId: string | null;
        vehicleText: string | null;
        observations: string | null;
        loadingZone: string | null;
        unloadingZone: string | null;
        attachmentKey: string | null;
        attachmentName: string | null;
        lines: NoteLine[];
        purchaseNotes: {
          supplierId: string;
          number: string | null;
          date: string;
          attachmentKey: string | null;
          attachmentName: string | null;
          lines: NoteLine[];
        }[];
      };
      setNumber(note.number ?? "");
      setDate(note.date.split("T")[0]);
      setSigned(note.signed ? "true" : "false");
      setProjectId(note.projectId);
      if (note.supplierId) {
        setExecution("subcontratado");
        setSupplierId(note.supplierId);
        setWorkerId("");
        setVehicleId(null);
        setIsManualVehicle(false);
        setVehicleText(note.vehicleText ?? "");
      } else {
        setExecution("propio");
        setWorkerId(note.workerId ?? "");
        setSupplierId("");
        if (note.vehicleId) {
          setVehicleId(note.vehicleId);
          setIsManualVehicle(false);
        } else if (note.vehicleText) {
          setVehicleText(note.vehicleText);
          setIsManualVehicle(true);
        }
      }
      setObservations(note.observations ?? "");
      setLoadingZone(note.loadingZone ?? "");
      setUnloadingZone(note.unloadingZone ?? "");
      setAttachmentKey(note.attachmentKey);
      setAttachmentName(note.attachmentName);
      setLines(
        note.lines.map((line) => ({
          materialId: line.materialId,
          serviceId: line.serviceId,
          unitType: line.unitType,
          quantity: line.quantity,
          price: line.price,
        })),
      );
      setPurchaseNotes(
        (note.purchaseNotes ?? []).map((purchase) => ({
          supplierId: purchase.supplierId,
          number: purchase.number ?? "",
          date: purchase.date.split("T")[0],
          attachmentKey: purchase.attachmentKey,
          attachmentName: purchase.attachmentName,
          lines: purchase.lines.map((line) => ({
            materialId: line.materialId,
            serviceId: line.serviceId,
            unitType: line.unitType,
            quantity: line.quantity,
            price: line.price,
          })),
          linesLocked: true,
        })),
      );
      setFormReady(true);
    }
  }, [isEdit, existingNote]);

  const changeExecution = (next: string) => {
    setExecution(next === "subcontratado" ? "subcontratado" : "propio");
    setWorkerId("");
    setSupplierId("");
    setVehicleId(null);
    setVehicleText("");
    setIsManualVehicle(false);
  };

  const handleVehicleChange = (v: string) => {
    if (v === "__manual__") {
      setIsManualVehicle(true);
      setVehicleId(null);
    } else if (v === "none" || !v) {
      setIsManualVehicle(false);
      setVehicleId(null);
      setVehicleText("");
    } else {
      setIsManualVehicle(false);
      setVehicleId(v);
      setVehicleText("");
    }
  };

  const updatePurchaseNote = (index: number, patch: Partial<PurchaseNote>) => {
    setPurchaseNotes(
      purchaseNotes.map((note, i) => (i === index ? {...note, ...patch} : note)),
    );
  };

  const changeSalesDate = (next: string) => {
    setPurchaseNotes((notes) =>
      notes.map((note) => (note.date === date ? {...note, date: next} : note)),
    );
    setDate(next);
  };

  const duplicatePurchaseNote = (index: number) => {
    setPurchaseNotes((notes) => {
      const source = notes[index];
      const copy: PurchaseNote = {
        supplierId: source.supplierId,
        number: "",
        date: source.date,
        attachmentKey: null,
        attachmentName: null,
        lines: source.lines.map((line) => ({...line})),
        linesLocked: false,
      };
      const next = [
        ...notes.slice(0, index + 1),
        copy,
        ...notes.slice(index + 1),
      ];
      return next.map((note, i) =>
        i === index + 1 ? note : {...note, linesLocked: true},
      );
    });
  };

  const addPurchaseNote = () => {
    setPurchaseNotes((notes) => {
      const next = [...notes, emptyPurchaseNote(date)];
      const openIndex = next.length - 1;
      return next.map((note, i) =>
        i === openIndex ? note : {...note, linesLocked: true},
      );
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purchaseNotes.some((note) => !note.supplierId)) {
      toast.error("Cada albarán de compra necesita un proveedor");
      return;
    }
    if (pendingUploads > 0) {
      toast.error("Espera a que termine la subida del archivo");
      return;
    }

    const subcontracted = execution === "subcontratado";
    const payload = {
      number: number.trim() || null,
      date,
      signed: signed === "true",
      projectId,
      workerId: subcontracted ? null : workerId,
      supplierId: subcontracted ? supplierId : null,
      vehicleId: subcontracted || isManualVehicle ? null : vehicleId,
      vehicleText: subcontracted
        ? vehicleText.trim() || null
        : isManualVehicle
          ? vehicleText || null
          : null,
      observations: observations.trim() || null,
      loadingZone: loadingZone.trim() || null,
      unloadingZone: unloadingZone.trim() || null,
      attachmentKey,
      attachmentName,
      lines: toPayloadLines(lines),
      purchaseNotes: purchaseNotes.map((note) => ({
        supplierId: note.supplierId,
        number: note.number.trim() || null,
        date: note.date,
        attachmentKey: note.attachmentKey,
        attachmentName: note.attachmentName,
        lines: toPayloadLines(note.lines),
      })),
    };

    try {
      if (isEdit && id) {
        await updateMutation.mutateAsync({id, data: payload});
        toast.success("Albarán actualizado correctamente");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Albarán creado correctamente");
      }
      navigate("/albaranes");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el albarán"));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <GoBackTitle
        icon={isEdit ? <IconEdit /> : <IconCirclePlus />}
        title={isEdit ? "Editar albarán de venta" : "Añadir nuevo albarán de venta"}
      />

      {!formReady ? (
        <Loader />
      ) : (
        <form noValidate onSubmit={handleSubmit}>
          <Card className="p-4">
            <CardContent className="flex flex-col gap-6">
              <Tabs.Root defaultValue="venta" className="flex flex-col gap-6">
                <Tabs.List className="inline-flex w-fit gap-1 rounded-lg bg-muted p-1">
                  <Tabs.Tab
                    value="venta"
                    className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none data-active:bg-background data-active:text-foreground data-active:shadow-sm"
                  >
                    Albarán de venta
                  </Tabs.Tab>
                  <Tabs.Tab
                    value="compra"
                    className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none data-active:bg-background data-active:text-foreground data-active:shadow-sm"
                  >
                    Albaranes de compra
                    <span className="rounded-full bg-background px-1.5 text-xs tabular-nums">
                      {purchaseNotes.length}
                    </span>
                  </Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel
                  value="venta"
                  keepMounted
                  className="flex flex-col gap-8"
                >
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-semibold">Datos del albarán</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <AppInput
                  label="Nº albarán"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                />
                <AppInput
                  label="Fecha"
                  type="date"
                  isRequired
                  value={date}
                  onChange={(e) => changeSalesDate(e.target.value)}
                />
                <AppCombobox
                  label="Obra"
                  isRequired
                  placeholder="Seleccionar obra"
                  options={projectOptions}
                  value={projectId}
                  onChange={setProjectId}
                  createLabel="Añadir nueva obra"
                  renderCreateForm={(close) => (
                    <ProjectForm
                      item={null}
                      onClose={close}
                      onCreated={setProjectId}
                    />
                  )}
                />
                <AppSelect
                  label="Ejecución"
                  options={EXECUTION_OPTIONS}
                  value={execution}
                  onChange={changeExecution}
                />
                {execution === "subcontratado" ? (
                  <AppCombobox
                    label="Empresa subcontratada"
                    isRequired
                    placeholder="Seleccionar empresa"
                    options={supplierOptions}
                    value={supplierId}
                    onChange={setSupplierId}
                    createLabel="Añadir nuevo proveedor"
                    renderCreateForm={(close) => (
                      <SupplierForm
                        item={null}
                        onClose={close}
                        onCreated={setSupplierId}
                      />
                    )}
                  />
                ) : (
                  <AppCombobox
                    label="Operario"
                    isRequired
                    placeholder="Seleccionar operario"
                    options={workerOptions(workersResult?.data ?? [], workerId)}
                    value={workerId}
                    onChange={setWorkerId}
                    createLabel="Añadir nuevo operario"
                    createSize="2xl"
                    renderCreateForm={
                      isAdmin
                        ? (close) => (
                            <WorkerForm
                              item={null}
                              onClose={close}
                              onCreated={setWorkerId}
                            />
                          )
                        : undefined
                    }
                  />
                )}
                <AppSelect
                  label="Firmado"
                  options={SIGNED_OPTIONS}
                  value={signed}
                  onChange={(v) => setSigned(v || "false")}
                />
                {execution === "subcontratado" ? (
                  <AppInput
                    label="Matrícula"
                    placeholder="Matrícula del vehículo"
                    value={vehicleText}
                    onChange={(e) => setVehicleText(e.target.value)}
                  />
                ) : (
                  <AppCombobox
                    label="Vehículo"
                    options={vehicleOptions}
                    value={isManualVehicle ? "__manual__" : (vehicleId ?? "none")}
                    onChange={handleVehicleChange}
                    createLabel="Añadir nuevo vehículo"
                    renderCreateForm={(close) => (
                      <VehicleForm
                        item={null}
                        onClose={close}
                        onCreated={handleVehicleChange}
                      />
                    )}
                  />
                )}
                {execution !== "subcontratado" && isManualVehicle && (
                  <AppInput
                    label="Vehículo (manual)"
                    placeholder="Escribir nombre del vehículo"
                    value={vehicleText}
                    onChange={(e) => setVehicleText(e.target.value)}
                  />
                )}
                <AppInput
                  label="Zona de carga"
                  value={loadingZone}
                  onChange={(e) => setLoadingZone(e.target.value)}
                />
                <AppInput
                  label="Zona de descarga"
                  value={unloadingZone}
                  onChange={(e) => setUnloadingZone(e.target.value)}
                />
                <div className="sm:col-span-2 lg:col-span-3">
                  <AppTextarea
                    label="Observaciones"
                    placeholder="Añadir observaciones"
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <AttachmentField
                    folder="delivery-notes"
                    fileKey={attachmentKey}
                    fileName={attachmentName}
                    onChange={({key, fileName}) => {
                      setAttachmentKey(key);
                      setAttachmentName(fileName);
                    }}
                    onBusyChange={(busy) =>
                      setPendingUploads((count) =>
                        Math.max(0, count + (busy ? 1 : -1)),
                      )
                    }
                  />
                </div>
              </div>
              </div>

              <DeliveryNoteLines
                title="Líneas de venta"
                lines={lines}
                materialOptions={materialOptions}
                serviceOptions={serviceOptions}
                suggestions={suggestions}
                onChange={setLines}
              />
                </Tabs.Panel>
                <Tabs.Panel
                  value="compra"
                  keepMounted
                  className="flex flex-col gap-4"
                >
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                  La obra es la del albarán de venta. La fecha se copia de la venta y se puede cambiar.
                </p>
                {purchaseNotes.map((purchase, index) => {
                  const supplierName = supplierOptions.find(
                    (option: {value: string; label: string}) =>
                      option.value === purchase.supplierId,
                  )?.label;
                  return (
                  <div
                    key={index}
                    className="flex flex-col gap-4 rounded-lg border p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h4 className="font-semibold">
                        {supplierName ?? `Albarán de compra ${index + 1}`}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2">
                        <ButtonBordered
                          label="Duplicar"
                          color="blue-600"
                          startContent={<IconCopy size={16} />}
                          onPress={() => duplicatePurchaseNote(index)}
                        />
                        {purchase.linesLocked ? (
                          <ButtonBordered
                            label="Editar líneas"
                            color="blue-600"
                            startContent={<IconEdit size={16} />}
                            onPress={() =>
                              updatePurchaseNote(index, {linesLocked: false})
                            }
                          />
                        ) : null}
                        <ButtonTable
                          tooltip="Quitar albarán de compra"
                          icon={<IconTrash size={20} className="stroke-red-600" />}
                          onClick={() =>
                            setPurchaseNotes(
                              purchaseNotes.filter((_, i) => i !== index),
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <AppCombobox
                        label="Proveedor"
                        isRequired
                        placeholder="Seleccionar proveedor"
                        options={supplierOptions}
                        value={purchase.supplierId}
                        onChange={(value) =>
                          updatePurchaseNote(index, {supplierId: value})
                        }
                        createLabel="Añadir nuevo proveedor"
                        renderCreateForm={(close) => (
                          <SupplierForm
                            item={null}
                            onClose={close}
                            onCreated={(id) =>
                              updatePurchaseNote(index, {supplierId: id})
                            }
                          />
                        )}
                      />
                      <AppInput
                        label="Nº albarán"
                        value={purchase.number}
                        onChange={(e) =>
                          updatePurchaseNote(index, {number: e.target.value})
                        }
                      />
                      <AppInput
                        label="Fecha"
                        type="date"
                        isRequired
                        value={purchase.date}
                        onChange={(e) =>
                          updatePurchaseNote(index, {date: e.target.value})
                        }
                      />
                    </div>
                    <AttachmentField
                      folder="purchase-notes"
                      fileKey={purchase.attachmentKey}
                      fileName={purchase.attachmentName}
                      onChange={({key, fileName}) =>
                        updatePurchaseNote(index, {
                          attachmentKey: key,
                          attachmentName: fileName,
                        })
                      }
                      onBusyChange={(busy) =>
                        setPendingUploads((count) =>
                          Math.max(0, count + (busy ? 1 : -1)),
                        )
                      }
                    />
                    <DeliveryNoteLines
                      lines={purchase.lines}
                      materialOptions={materialOptions}
                      serviceOptions={serviceOptions}
                      readOnly={purchase.linesLocked}
                      onChange={(next) => updatePurchaseNote(index, {lines: next})}
                    />
                  </div>
                  );
                })}
                <ButtonBordered
                  label="Añadir albarán de compra"
                  color="blue-600"
                  className="w-full"
                  startContent={<IconPlus />}
                  onPress={addPurchaseNote}
                />
              </div>
                </Tabs.Panel>
              </Tabs.Root>
            </CardContent>
            <CardFooter>
              <div className="flex w-full justify-end gap-4">
                <ButtonBordered
                  label="Cancelar"
                  color="red-600"
                  startContent={<IconCancel />}
                  onPress={() => navigate("/albaranes")}
                  isDisabled={isPending}
                />
                <ButtonBordered
                  label={isEdit ? "Guardar cambios" : "Crear albarán"}
                  color="green-600"
                  type="submit"
                  startContent={<IconDeviceFloppy />}
                  isLoading={isPending}
                  isDisabled={
                    isPending ||
                    pendingUploads > 0 ||
                    !projectId ||
                    (execution === "subcontratado" ? !supplierId : !workerId)
                  }
                />
              </div>
            </CardFooter>
          </Card>
        </form>
      )}
    </div>
  );
}
