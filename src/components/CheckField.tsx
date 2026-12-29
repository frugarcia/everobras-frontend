import type {ReactNode} from "react";
import {Field} from "@/components/ui/app-input";
import type {TOption} from "@/components/ui/app-select";

export function CheckField({
  label,
  description,
  checked,
  onChange,
  isDisabled,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  isDisabled?: boolean;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 size-4 shrink-0 accent-primary"
        checked={checked}
        disabled={isDisabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {description ? (
          <span className="text-xs text-muted-foreground">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

/** Selección múltiple con casillas, para listas cortas. */
export function CheckList({
  label,
  options,
  value,
  onChange,
  emptyMessage = "No hay opciones",
  footer,
}: {
  label: string;
  options: TOption[];
  value: string[];
  onChange: (value: string[]) => void;
  emptyMessage?: string;
  footer?: ReactNode;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-col gap-3 rounded-md border p-3">
        {options.length === 0 ? (
          <span className="text-sm text-muted-foreground">{emptyMessage}</span>
        ) : (
          <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
            {options.map((option) => (
              <CheckField
                key={option.value}
                label={option.label}
                checked={value.includes(option.value)}
                onChange={(checked) =>
                  onChange(
                    checked
                      ? [...value, option.value]
                      : value.filter((item) => item !== option.value),
                  )
                }
              />
            ))}
          </div>
        )}
        {footer}
      </div>
    </Field>
  );
}
