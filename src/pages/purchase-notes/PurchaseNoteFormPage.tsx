import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {IconCancel, IconDeviceFloppy, IconReceipt} from "@tabler/icons-react";
import {toast} from "sonner";
import {AttachmentField} from "@/components/AttachmentField";
import ButtonBordered from "@/components/ButtonBordered";
import GoBackTitle from "@/components/GoBackTitle";
import Loader from "@/components/Loader";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {Card, CardContent, CardFooter} from "@/components/ui/card";
import {
  useMaterials,
  usePurchaseNote,
  useServices,
  useSuppliers,
  useUpdatePurchaseNote,
} from "@/hooks/useQueries";
import {getErrorMessage} from "@/lib/errors";
import DeliveryNoteLines from "@/pages/delivery-notes/DeliveryNoteLines";
import {EMPTY_NOTE_LINE, toPayloadLines, type NoteLine} from "@/pages/delivery-notes/noteLines";
import {SupplierForm} from "@/pages/maintenance/SuppliersPage";
import PurchaseAssociation from "./PurchaseAssociation";
import type {PurchaseNoteRecord} from "./types";

export default function PurchaseNoteFormPage() {
  const {id = ""} = useParams();
  const navigate = useNavigate();
  const {data, isLoading, error} = usePurchaseNote(id);
  const note = data as PurchaseNoteRecord | undefined;
  const updateMutation = useUpdatePurchaseNote();

  const {data: materialsResult} = useMaterials({limit: 9999});
  const {data: servicesResult} = useServices({limit: 9999});
  const {data: suppliersResult} = useSuppliers({limit: 9999});

  const [supplierId, setSupplierId] = useState("");
  const [number, setNumber] = useState("");
  const [date, setDate] = useState("");
  const [attachmentKey, setAttachmentKey] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [lines, setLines] = useState<NoteLine[]>([{...EMPTY_NOTE_LINE}]);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!note || ready) return;
    setSupplierId(note.supplierId);
    setNumber(note.number ?? "");
    setDate(note.date.split("T")[0]);
    setAttachmentKey(note.attachmentKey);
    setAttachmentName(note.attachmentName);
    setLines(
      note.lines.length > 0
        ? note.lines.map((line) => ({
            materialId: line.materialId,
            serviceId: line.serviceId,
            unitType: line.unitType,
            quantity: line.quantity,
            price: line.price,
          }))
        : [{...EMPTY_NOTE_LINE}],
    );
    setReady(true);
  }, [note, ready]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      toast.error("El albarán de compra necesita un proveedor");
      return;
    }
    if (pendingUploads > 0) {
      toast.error("Espera a que termine la subida del archivo");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        id,
        data: {
          supplierId,
          number: number.trim() || null,
          date,
          attachmentKey,
          attachmentName,
          lines: toPayloadLines(lines),
        },
      });
      toast.success("Albarán de compra actualizado");
      navigate(`/albaranes-compra/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar el albarán de compra"));
    }
  };

  if (isLoading || (note && !ready)) return <Loader />;

  if (error || !note) {
    return (
      <p className="text-sm text-muted-foreground">
        No se ha encontrado el albarán de compra.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <GoBackTitle
        icon={<IconReceipt />}
        title={`Editar albarán de compra ${note.number ?? ""}`.trim()}
        subtitle={note.supplier.commercialName}
      />
      <form noValidate onSubmit={handleSubmit}>
        <Card className="p-4">
          <CardContent className="flex flex-col gap-6">
            <PurchaseAssociation note={note.salesDeliveryNote} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AppCombobox
                label="Proveedor"
                isRequired
                placeholder="Seleccionar proveedor"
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
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <AttachmentField
              folder="purchase-notes"
              fileKey={attachmentKey}
              fileName={attachmentName}
              onChange={({key, fileName}) => {
                setAttachmentKey(key);
                setAttachmentName(fileName);
              }}
              onBusyChange={(busy) =>
                setPendingUploads((count) => Math.max(0, count + (busy ? 1 : -1)))
              }
            />
            <DeliveryNoteLines
              title="Líneas"
              lines={lines}
              materialOptions={materialOptions}
              serviceOptions={serviceOptions}
              onChange={setLines}
            />
          </CardContent>
          <CardFooter>
            <div className="flex w-full justify-end gap-4">
              <ButtonBordered
                label="Cancelar"
                color="red-600"
                startContent={<IconCancel />}
                onPress={() => navigate(`/albaranes-compra/${id}`)}
                isDisabled={updateMutation.isPending}
              />
              <ButtonBordered
                label="Guardar cambios"
                color="green-600"
                type="submit"
                startContent={<IconDeviceFloppy />}
                isLoading={updateMutation.isPending}
                isDisabled={
                  updateMutation.isPending || pendingUploads > 0 || !supplierId
                }
              />
            </div>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
