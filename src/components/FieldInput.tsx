import type {ComponentProps} from "react";
import type {AnyFieldApi} from "@tanstack/react-form";
import {AppInput, AppTextarea} from "@/components/ui/app-input";
import {fieldErrorProps} from "@/lib/form";

/** AppInput enlazado a un campo de texto de TanStack Form. */
export function FieldInput({
  field,
  ...props
}: {field: AnyFieldApi} & Omit<ComponentProps<typeof AppInput>, "value" | "onChange" | "onBlur">) {
  return (
    <AppInput
      {...props}
      value={field.state.value}
      onChange={(event) => field.handleChange(event.target.value)}
      onBlur={field.handleBlur}
      {...fieldErrorProps(field)}
    />
  );
}

export function FieldTextarea({
  field,
  ...props
}: {field: AnyFieldApi} & Omit<
  ComponentProps<typeof AppTextarea>,
  "value" | "onChange" | "onBlur"
>) {
  return (
    <AppTextarea
      {...props}
      value={field.state.value}
      onChange={(event) => field.handleChange(event.target.value)}
      onBlur={field.handleBlur}
      {...fieldErrorProps(field)}
    />
  );
}
