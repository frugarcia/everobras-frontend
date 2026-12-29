import type {ReactNode} from "react";
import {IconList, IconPlus, IconTrash} from "@tabler/icons-react";
import ButtonBordered from "@/components/ButtonBordered";
import ButtonTable from "@/components/ButtonTable";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {AppSelect, type TOption} from "@/components/ui/app-select";
import {
  EMPTY_MACHINE_LINE,
  EMPTY_TRUCK_LINE,
  MEASURE_OPTIONS,
  hoursBetween,
  type MachineLine,
  type TruckLine,
} from "./partLines";

interface LinesProps<T> {
  lines: T[];
  /** Todas las obras, para las líneas que no son de la del parte. */
  projectOptions: TOption[];
  onChange: (lines: T[]) => void;
}

function LinesSection<T extends MachineLine | TruckLine>({
  lines,
  projectOptions,
  onChange,
  emptyLine,
  gridClassName,
  renderFields,
}: LinesProps<T> & {
  emptyLine: T;
  gridClassName: string;
  /** Campos propios de cada tipo de parte. */
  renderFields: (line: T, update: (patch: Partial<T>) => void) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconList size={20} className="text-muted-foreground" />
          <h3 className="text-lg font-semibold">Líneas</h3>
        </div>
        <ButtonBordered
          label="Añadir línea"
          color="blue-600"
          startContent={<IconPlus />}
          onPress={() => onChange([...lines, emptyLine])}
        />
      </div>
      {lines.map((line, index) => {
        const update = (patch: Partial<T>) =>
          onChange(lines.map((item, i) => (i === index ? {...item, ...patch} : item)));
        return (
          <div key={index} className="flex flex-col gap-3 rounded-lg bg-muted p-3">
            <div className={gridClassName}>{renderFields(line, update)}</div>
            <div className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
              <AppCombobox
                label="Obra de la línea"
                placeholder="La misma del parte"
                options={projectOptions}
                value={line.projectId}
                inputClassName="bg-background"
                onChange={(projectId) => update({projectId} as Partial<T>)}
              />
              <AppInput
                label="Horas facturables"
                type="number"
                min="0"
                step="0.001"
                placeholder="Igual que trabajadas"
                className="bg-background"
                value={line.billableHours}
                onChange={(e) => update({billableHours: e.target.value} as Partial<T>)}
              />
              <div className="flex h-9 items-center justify-center">
                <ButtonTable
                  tooltip="Eliminar línea"
                  isDisabled={lines.length <= 1}
                  icon={<IconTrash size={20} className="stroke-red-600" />}
                  onClick={() => onChange(lines.filter((_, i) => i !== index))}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TruckLines(props: LinesProps<TruckLine>) {
  return (
    <LinesSection
      {...props}
      emptyLine={EMPTY_TRUCK_LINE}
      gridClassName="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_9rem_9rem]"
      renderFields={(line, update) => (
        <>
          <AppInput
            label="Carga"
            className="bg-background"
            value={line.loadText}
            onChange={(e) => update({loadText: e.target.value})}
          />
          <AppInput
            label="Descarga"
            className="bg-background"
            value={line.unloadText}
            onChange={(e) => update({unloadText: e.target.value})}
          />
          <AppInput
            label="Total viaje/horas"
            type="number"
            min="0"
            step="0.001"
            className="bg-background"
            value={line.amount}
            onChange={(e) => update({amount: e.target.value})}
          />
          <AppSelect
            label="Unidad"
            options={MEASURE_OPTIONS}
            value={line.measure}
            triggerClassName="bg-background"
            onChange={(value) => update({measure: value === "HORAS" ? "HORAS" : "VIAJES"})}
          />
          <AppInput
            label="Horas trabajadas"
            type="number"
            min="0"
            step="0.001"
            className="bg-background"
            // Medida en horas, el total de la línea ya son las trabajadas.
            isDisabled={line.measure === "HORAS"}
            value={line.measure === "HORAS" ? line.amount : line.totalHours}
            onChange={(e) => update({totalHours: e.target.value})}
          />
        </>
      )}
    />
  );
}

export function MachineLines(props: LinesProps<MachineLine>) {
  /** Al cambiar una hora se recalcula el total, que se puede corregir (descansos). */
  function withHours(line: MachineLine, patch: Partial<MachineLine>) {
    const next = {...line, ...patch};
    const hours = hoursBetween(next.startTime, next.endTime);
    return hours == null ? patch : {...patch, totalHours: String(hours)};
  }

  return (
    <LinesSection
      {...props}
      emptyLine={EMPTY_MACHINE_LINE}
      gridClassName="grid items-end gap-3 sm:grid-cols-3 lg:grid-cols-[8rem_8rem_8rem_1fr]"
      renderFields={(line, update) => (
        <>
          <AppInput
            label="Hora inicio"
            type="time"
            className="bg-background"
            value={line.startTime}
            onChange={(e) => update(withHours(line, {startTime: e.target.value}))}
          />
          <AppInput
            label="Hora fin"
            type="time"
            className="bg-background"
            value={line.endTime}
            onChange={(e) => update(withHours(line, {endTime: e.target.value}))}
          />
          <AppInput
            label="Horas trabajadas"
            type="number"
            min="0"
            step="0.001"
            className="bg-background"
            value={line.totalHours}
            onChange={(e) => update({totalHours: e.target.value})}
          />
          <AppInput
            label="Descripción del trabajo"
            className="bg-background"
            value={line.workDescription}
            onChange={(e) => update({workDescription: e.target.value})}
          />
        </>
      )}
    />
  );
}
