import {AppSelect, type TOption} from "@/components/ui/app-select";

/** Filtro de un listado: `""` es «todos», que va como primera opción. */
export default function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: TOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <AppSelect
      label={label}
      options={[{value: "all", label: allLabel}, ...options]}
      value={value || "all"}
      onChange={(next) => onChange(next === "all" ? "" : next)}
    />
  );
}
