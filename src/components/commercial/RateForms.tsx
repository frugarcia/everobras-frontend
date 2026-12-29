import {useState} from "react";
import {IconCurrencyEuro} from "@tabler/icons-react";
import {toast} from "sonner";
import FormModal from "@/components/FormModal";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {AppSelect} from "@/components/ui/app-select";
import {useChangeRatePrice, useCreateRate, useUpdateRate} from "@/hooks/useCustomerQueries";
import {useMaterials, useServices} from "@/hooks/useQueries";
import {formatUnitPrice, parseWrittenAmount} from "@/lib/amounts";
import {rateConcept, type Rate, type RateOwner} from "@/lib/customers";
import {formatDay, toDateInput, todayISO} from "@/lib/dates";
import {getErrorMessage} from "@/lib/errors";
import {UNIT_TYPE_OPTIONS} from "@/pages/delivery-notes/noteLines";

const icon = <IconCurrencyEuro size={20} className="text-primary" />;

const toOptions = (items: {id: string; name: string}[] | undefined) =>
  (items ?? []).map((item) => ({value: item.id, label: item.name}));

export function RateCreateForm({owner, onClose}: {owner: RateOwner; onClose: () => void}) {
  const {data: services} = useServices({limit: 9999});
  const {data: materials} = useMaterials({limit: 9999});
  const [values, setValues] = useState({
    serviceId: "",
    materialId: "",
    unitType: "HORAS",
    price: "",
    validFrom: todayISO(),
    validTo: "",
    description: "",
    notes: "",
  });
  const createMutation = useCreateRate();
  const change = (patch: Partial<typeof values>) =>
    setValues((current) => ({...current, ...patch}));

  async function submit() {
    const price = parseWrittenAmount(values.price);
    if (!values.serviceId && !values.materialId) {
      toast.error("Elige un servicio, un material o ambos");
      return;
    }
    if (!price || !values.validFrom) {
      toast.error("Indica el precio y desde cuándo se aplica");
      return;
    }
    try {
      await createMutation.mutateAsync({
        ...owner,
        serviceId: values.serviceId || null,
        materialId: values.materialId || null,
        unitType: values.unitType,
        price,
        validFrom: values.validFrom,
        validTo: values.validTo || null,
        description: values.description.trim() || null,
        notes: values.notes.trim() || null,
      });
      toast.success("Tarifa creada");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al crear la tarifa"));
    }
  }

  return (
    <FormModal
      title="Nueva tarifa"
      icon={icon}
      isPending={createMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm text-muted-foreground">
        El precio se sugiere en los albaranes con ese mismo servicio, material y unidad.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AppCombobox
          label="Servicio"
          placeholder="Ninguno"
          options={toOptions(services?.data)}
          value={values.serviceId}
          onChange={(serviceId) => change({serviceId})}
        />
        <AppCombobox
          label="Material"
          placeholder="Ninguno"
          options={toOptions(materials?.data)}
          value={values.materialId}
          onChange={(materialId) => change({materialId})}
        />
        <AppSelect
          label="Unidad"
          isRequired
          options={UNIT_TYPE_OPTIONS}
          value={values.unitType}
          onChange={(unitType) => change({unitType: unitType || "HORAS"})}
        />
        <AppInput
          label="Precio (€)"
          isRequired
          inputMode="decimal"
          value={values.price}
          onChange={(event) => change({price: event.target.value})}
        />
        <AppInput
          label="Se aplica desde"
          type="date"
          isRequired
          value={values.validFrom}
          onChange={(event) => change({validFrom: event.target.value})}
        />
        <AppInput
          label="Hasta"
          type="date"
          description="Vacía si no tiene fin"
          value={values.validTo}
          onChange={(event) => change({validTo: event.target.value})}
        />
      </div>
      <AppInput
        label="Descripción"
        maxLength={300}
        value={values.description}
        onChange={(event) => change({description: event.target.value})}
      />
      <AppTextarea
        label="Observaciones"
        maxLength={2000}
        value={values.notes}
        onChange={(event) => change({notes: event.target.value})}
      />
    </FormModal>
  );
}

/** Cambia el precio desde una fecha; el anterior queda en el historial. */
export function RatePriceForm({rate, onClose}: {rate: Rate; onClose: () => void}) {
  const [price, setPrice] = useState("");
  const [validFrom, setValidFrom] = useState(todayISO());
  const priceMutation = useChangeRatePrice();

  async function submit() {
    const amount = parseWrittenAmount(price);
    if (!amount || !validFrom) {
      toast.error("Indica el precio y desde cuándo se aplica");
      return;
    }
    try {
      await priceMutation.mutateAsync({id: rate.id, price: amount, validFrom});
      toast.success("Precio actualizado");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al cambiar el precio"));
    }
  }

  return (
    <FormModal
      title="Cambiar precio"
      icon={icon}
      isPending={priceMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm">
        {rateConcept(rate)} ({rate.unitType}): ahora {formatUnitPrice(rate.price)}, desde el{" "}
        {formatDay(rate.validFrom)}. Los albaranes ya guardados no cambian.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AppInput
          label="Nuevo precio (€)"
          isRequired
          inputMode="decimal"
          autoFocus
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <AppInput
          label="Se aplica desde"
          type="date"
          isRequired
          value={validFrom}
          onChange={(event) => setValidFrom(event.target.value)}
        />
      </div>
    </FormModal>
  );
}

export function RateEditForm({rate, onClose}: {rate: Rate; onClose: () => void}) {
  const [description, setDescription] = useState(rate.description ?? "");
  const [notes, setNotes] = useState(rate.notes ?? "");
  const [validTo, setValidTo] = useState(toDateInput(rate.validTo));
  const updateMutation = useUpdateRate();

  async function submit() {
    try {
      await updateMutation.mutateAsync({
        id: rate.id,
        data: {
          description: description.trim() || null,
          notes: notes.trim() || null,
          validTo: validTo || null,
        },
      });
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar la tarifa"));
    }
  }

  return (
    <FormModal
      title="Editar tarifa"
      icon={icon}
      isPending={updateMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <p className="text-sm text-muted-foreground">
        {rateConcept(rate)} ({rate.unitType}): {formatUnitPrice(rate.price)}. Para otro importe usa
        «Cambiar precio».
      </p>
      <AppInput
        label="Se aplica hasta"
        type="date"
        description="Vacía si no tiene fin"
        value={validTo}
        onChange={(event) => setValidTo(event.target.value)}
      />
      <AppInput
        label="Descripción"
        maxLength={300}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <AppTextarea
        label="Observaciones"
        maxLength={2000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
    </FormModal>
  );
}
