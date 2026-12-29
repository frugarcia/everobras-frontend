import {useState, type ReactNode} from "react";
import {IconEdit, IconFileDollar} from "@tabler/icons-react";
import {toast} from "sonner";
import ButtonBordered from "@/components/ButtonBordered";
import {CheckField} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import ItemCard from "@/components/ItemCard";
import Modal, {ModalContent} from "@/components/Modal";
import Notice from "@/components/Notice";
import RenderWhenLoad from "@/components/RenderWhenLoad";
import SectionTitle from "@/components/SectionTitle";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {Card, CardContent} from "@/components/ui/card";
import {useSaveTerms, useTerms} from "@/hooks/useCustomerQueries";
import {formatNumber, parseWrittenAmount, writtenAmount} from "@/lib/amounts";
import type {CommercialTerms} from "@/lib/customers";
import {getErrorMessage} from "@/lib/errors";

/** Entero escrito en un campo opcional: `undefined` si no es válido. */
function optionalInteger(value: string, min: number, max: number) {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : undefined;
}

function TermsForm({
  path,
  initial,
  onClose,
}: {
  path: string;
  initial: CommercialTerms | null;
  onClose: () => void;
}) {
  const [values, setValues] = useState({
    paymentMethod: initial?.paymentMethod ?? "",
    paymentDays: writtenAmount(initial?.paymentDays),
    fixedPaymentDay: writtenAmount(initial?.fixedPaymentDay),
    billingFrequency: initial?.billingFrequency ?? "",
    requiresProforma: initial?.requiresProforma ?? false,
    requiresApproval: initial?.requiresApproval ?? false,
    requiresOrderNumber: initial?.requiresOrderNumber ?? false,
    billingEmail: initial?.billingEmail ?? "",
    collectionEmail: initial?.collectionEmail ?? "",
    retentionPercent: writtenAmount(initial?.retentionPercent),
    notes: initial?.notes ?? "",
  });
  const saveMutation = useSaveTerms(path);
  const change = (patch: Partial<typeof values>) =>
    setValues((current) => ({...current, ...patch}));

  async function submit() {
    const paymentDays = optionalInteger(values.paymentDays, 0, 365);
    const fixedPaymentDay = optionalInteger(values.fixedPaymentDay, 1, 31);
    const retentionPercent = values.retentionPercent.trim()
      ? parseWrittenAmount(values.retentionPercent)
      : null;
    if (paymentDays === undefined) {
      toast.error("El plazo de pago tiene que ser un número de días entre 0 y 365");
      return;
    }
    if (fixedPaymentDay === undefined) {
      toast.error("El día fijo de pago tiene que estar entre 1 y 31");
      return;
    }
    if (values.retentionPercent.trim() && (retentionPercent == null || retentionPercent > 100)) {
      toast.error("La retención tiene que estar entre 0 y 100 %");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        ...values,
        paymentDays,
        fixedPaymentDay,
        retentionPercent,
        paymentMethod: values.paymentMethod.trim() || null,
        billingFrequency: values.billingFrequency.trim() || null,
        billingEmail: values.billingEmail.trim() || null,
        collectionEmail: values.collectionEmail.trim() || null,
        notes: values.notes.trim() || null,
      });
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar las condiciones"));
    }
  }

  return (
    <FormModal
      title="Condiciones comerciales"
      icon={<IconFileDollar size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AppInput
          label="Forma de pago"
          placeholder="Transferencia, pagaré, confirming…"
          maxLength={200}
          value={values.paymentMethod}
          onChange={(event) => change({paymentMethod: event.target.value})}
        />
        <AppInput
          label="Periodicidad de facturación"
          placeholder="Mensual, por certificación…"
          maxLength={200}
          value={values.billingFrequency}
          onChange={(event) => change({billingFrequency: event.target.value})}
        />
        <AppInput
          label="Plazo de pago (días)"
          inputMode="numeric"
          value={values.paymentDays}
          onChange={(event) => change({paymentDays: event.target.value})}
        />
        <AppInput
          label="Día fijo de pago"
          inputMode="numeric"
          value={values.fixedPaymentDay}
          onChange={(event) => change({fixedPaymentDay: event.target.value})}
        />
        <AppInput
          label="Email para facturas"
          type="email"
          value={values.billingEmail}
          onChange={(event) => change({billingEmail: event.target.value})}
        />
        <AppInput
          label="Email para cobros"
          type="email"
          value={values.collectionEmail}
          onChange={(event) => change({collectionEmail: event.target.value})}
        />
        <AppInput
          label="Retención de garantía (%)"
          inputMode="decimal"
          value={values.retentionPercent}
          onChange={(event) => change({retentionPercent: event.target.value})}
        />
      </div>
      <div className="flex flex-col gap-3">
        <CheckField
          label="Necesita proforma antes de la factura"
          checked={values.requiresProforma}
          onChange={(requiresProforma) => change({requiresProforma})}
        />
        <CheckField
          label="Necesita la conformidad del cliente"
          checked={values.requiresApproval}
          onChange={(requiresApproval) => change({requiresApproval})}
        />
        <CheckField
          label="Número de pedido obligatorio"
          checked={values.requiresOrderNumber}
          onChange={(requiresOrderNumber) => change({requiresOrderNumber})}
        />
      </div>
      <AppTextarea
        label="Observaciones"
        maxLength={4000}
        value={values.notes}
        onChange={(event) => change({notes: event.target.value})}
      />
    </FormModal>
  );
}

/**
 * Condiciones de un cliente o de una obra (`path`: `/customers/:id` o
 * `/projects/:id`). `fallbackPath` es de dónde se toman los valores para
 * empezar a rellenarlas si todavía no hay.
 */
export default function TermsPanel({
  path,
  fallbackPath,
  description,
}: {
  path: string;
  fallbackPath?: string;
  description: ReactNode;
}) {
  const {data: terms, isLoading, error} = useTerms(path);
  const {data: fallback} = useTerms(
    fallbackPath ?? path,
    Boolean(fallbackPath) && terms === null,
  );
  const [isEditing, setIsEditing] = useState(false);
  const yesNo = (value: boolean) => (value ? "Sí" : "No");

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle title="Condiciones comerciales" description={description}>
        <ButtonBordered
          label="Editar condiciones"
          color="blue-600"
          startContent={<IconEdit />}
          isDisabled={isLoading || Boolean(error)}
          onPress={() => setIsEditing(true)}
        />
      </SectionTitle>
      <RenderWhenLoad isLoading={isLoading} error={error}>
        {terms ? (
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <ItemCard label="Forma de pago" value={terms.paymentMethod || "—"} />
                <ItemCard
                  label="Plazo de pago"
                  value={terms.paymentDays == null ? "—" : `${terms.paymentDays} días`}
                />
                <ItemCard label="Día fijo de pago" value={terms.fixedPaymentDay ?? "—"} />
                <ItemCard
                  label="Periodicidad de facturación"
                  value={terms.billingFrequency || "—"}
                />
                <ItemCard label="Email para facturas" value={terms.billingEmail || "—"} />
                <ItemCard label="Email para cobros" value={terms.collectionEmail || "—"} />
                <ItemCard label="Necesita proforma" value={yesNo(terms.requiresProforma)} />
                <ItemCard label="Necesita conformidad" value={yesNo(terms.requiresApproval)} />
                <ItemCard
                  label="Número de pedido obligatorio"
                  value={yesNo(terms.requiresOrderNumber)}
                />
                <ItemCard
                  label="Retención de garantía"
                  value={
                    terms.retentionPercent == null
                      ? "—"
                      : `${formatNumber(terms.retentionPercent)} %`
                  }
                />
              </div>
              {terms.notes ? (
                <ItemCard
                  label="Observaciones"
                  value={<span className="whitespace-pre-wrap">{terms.notes}</span>}
                />
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <Notice>
            Todavía no se han indicado.
            {fallback ? " Al editarlas se parte de las del cliente." : ""}
          </Notice>
        )}
      </RenderWhenLoad>
      <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} size="2xl">
        <ModalContent>
          {isEditing ? (
            <TermsForm
              path={path}
              initial={terms ?? fallback ?? null}
              onClose={() => setIsEditing(false)}
            />
          ) : null}
        </ModalContent>
      </Modal>
    </div>
  );
}
