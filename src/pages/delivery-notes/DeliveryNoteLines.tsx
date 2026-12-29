import {IconList, IconPlus, IconTrash} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {Button} from "@/components/ui/app-button";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {MaterialForm} from "@/pages/maintenance/MaterialsPage";
import {ServiceForm} from "@/pages/maintenance/ServicesPage";
import type {TOption} from "@/components/ui/app-select";
import {formatQuantity, formatUnitPrice} from "@/lib/amounts";
import {RATE_LEVEL_LABEL, type RateSuggestion} from "@/lib/customers";
import {
  EMPTY_NOTE_LINE,
  UNIT_TYPE_OPTIONS,
  type NoteLine,
} from "./noteLines";

function optionLabel(options: TOption[], value: string | null) {
  if (!value || value === "none") return "—";
  return options.find((option) => option.value === value)?.label ?? "—";
}

function ReadValue({label, value}: {label: string; value: string}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm">{value}</span>
    </div>
  );
}

export default function DeliveryNoteLines({
  title = "Líneas",
  lines,
  materialOptions,
  serviceOptions,
  onChange,
  readOnly = false,
  suggestions,
}: {
  title?: string;
  lines: NoteLine[];
  materialOptions: TOption[];
  serviceOptions: TOption[];
  onChange: (lines: NoteLine[]) => void;
  readOnly?: boolean;
  /** Precio de tarifa de cada línea, en el mismo orden. Solo se aplica si se pulsa. */
  suggestions?: RateSuggestion[];
}) {
  const updateLine = (
    index: number,
    field: keyof NoteLine,
    value: string | number | null,
  ) => {
    onChange(
      lines.map((line, i) => (i === index ? {...line, [field]: value} : line)),
    );
  };

  const total = lines.reduce(
    (sum, line) => sum + Number(line.quantity) * Number(line.price),
    0,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <IconList size={20} className="text-muted-foreground" />
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      {lines.map((line, i) => {
        const amount = Number(line.quantity) * Number(line.price);
        const suggestion = suggestions?.[i];
        if (readOnly) {
          return (
            <div
              key={i}
              className="grid gap-3 rounded-lg bg-muted p-3 sm:grid-cols-2 lg:grid-cols-6"
            >
              <ReadValue
                label="Material"
                value={optionLabel(materialOptions, line.materialId)}
              />
              <ReadValue
                label="Servicio"
                value={optionLabel(serviceOptions, line.serviceId)}
              />
              <ReadValue label="Tipo unidad" value={line.unitType || "—"} />
              <ReadValue
                label="Cantidad"
                value={formatQuantity(Number(line.quantity))}
              />
              <ReadValue label="Precio" value={formatUnitPrice(Number(line.price))} />
              <ReadValue label="Importe" value={formatUnitPrice(amount)} />
            </div>
          );
        }
        return (
          <div
            key={i}
            className="grid items-end gap-3 rounded-lg bg-muted p-3 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1fr_1fr_1fr_auto_auto]"
          >
            <AppCombobox
              label="Material"
              options={materialOptions}
              value={line.materialId ?? "none"}
              onChange={(v) =>
                updateLine(i, "materialId", v === "none" || !v ? null : v)
              }
              inputClassName="bg-background"
              createLabel="Añadir nuevo material"
              renderCreateForm={(close) => (
                <MaterialForm
                  item={null}
                  onClose={close}
                  onCreated={(id) => updateLine(i, "materialId", id)}
                />
              )}
            />
            <AppCombobox
              label="Servicio"
              options={serviceOptions}
              value={line.serviceId ?? "none"}
              onChange={(v) =>
                updateLine(i, "serviceId", v === "none" || !v ? null : v)
              }
              inputClassName="bg-background"
              createLabel="Añadir nuevo servicio"
              renderCreateForm={(close) => (
                <ServiceForm
                  item={null}
                  onClose={close}
                  onCreated={(id) => updateLine(i, "serviceId", id)}
                />
              )}
            />
            <AppCombobox
              label="Tipo unidad"
              options={UNIT_TYPE_OPTIONS}
              value={line.unitType}
              onChange={(v) => updateLine(i, "unitType", v || "HORAS")}
              inputClassName="bg-background"
            />
            <AppInput
              label="Cantidad"
              type="number"
              min="0"
              step="0.001"
              className="bg-background"
              value={line.quantity}
              onChange={(e) =>
                updateLine(i, "quantity", parseFloat(e.target.value) || 0)
              }
            />
            <AppInput
              label="Precio (€)"
              type="number"
              min="0"
              step="0.001"
              className="bg-background"
              value={line.price}
              onChange={(e) =>
                updateLine(i, "price", parseFloat(e.target.value) || 0)
              }
            />
            <div className="flex h-9 flex-col justify-center">
              <span className="text-xs text-muted-foreground">Importe</span>
              <span className="text-sm font-medium tabular-nums">{formatUnitPrice(amount)}</span>
            </div>
            <div className="flex h-9 items-center justify-center">
              <ButtonTable
                tooltip="Eliminar línea"
                isDisabled={lines.length <= 1}
                icon={<IconTrash size={20} className="stroke-red-600" />}
                onClick={() => onChange(lines.filter((_, index) => index !== i))}
              />
            </div>
            {suggestion && suggestion.price !== Number(line.price) ? (
              <div className="flex flex-wrap items-center gap-2 text-sm sm:col-span-full">
                <span>
                  Tarifa: <strong>{formatUnitPrice(suggestion.price)}</strong> (
                  {RATE_LEVEL_LABEL[suggestion.level]})
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => updateLine(i, "price", suggestion.price)}
                >
                  Aplicar
                </Button>
              </div>
            ) : null}
          </div>
        );
      })}
      <div className="flex justify-end">
        <p className="text-sm font-medium">
          Total{" "}
          <span className="tabular-nums">{formatUnitPrice(total)}</span>
        </p>
      </div>
      {readOnly ? null : (
        <ButtonBordered
          label="Añadir línea"
          color="blue-600"
          className="w-full"
          startContent={<IconPlus />}
          onPress={() => onChange([...lines, {...EMPTY_NOTE_LINE}])}
        />
      )}
    </div>
  );
}
