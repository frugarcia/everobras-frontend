import {AppInput} from "@/components/ui/app-input";

export interface VersionDates {
  issueDate: string;
  signedDate: string;
  expiryDate: string;
}

/** Las tres fechas de una versión de un documento. */
export default function VersionFields({
  value,
  onChange,
}: {
  value: VersionDates;
  onChange: (patch: Partial<VersionDates>) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <AppInput
        label="Fecha de emisión"
        type="date"
        value={value.issueDate}
        onChange={(event) => onChange({issueDate: event.target.value})}
      />
      <AppInput
        label="Fecha de firma"
        type="date"
        value={value.signedDate}
        onChange={(event) => onChange({signedDate: event.target.value})}
      />
      <AppInput
        label="Fecha de caducidad"
        type="date"
        description="Vacía si no caduca"
        value={value.expiryDate}
        onChange={(event) => onChange({expiryDate: event.target.value})}
      />
    </div>
  );
}
