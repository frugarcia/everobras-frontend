import {IconChevronLeft, IconChevronRight} from "@tabler/icons-react";
import {Button} from "@/components/ui/app-button";

export default function YearPicker({
  year,
  onChange,
}: {
  year: number;
  onChange: (year: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        isIconOnly
        aria-label="Año anterior"
        onPress={() => onChange(year - 1)}
      >
        <IconChevronLeft size={18} />
      </Button>
      <span className="min-w-14 text-center text-lg font-semibold">{year}</span>
      <Button
        variant="outline"
        isIconOnly
        aria-label="Año siguiente"
        onPress={() => onChange(year + 1)}
      >
        <IconChevronRight size={18} />
      </Button>
    </div>
  );
}
