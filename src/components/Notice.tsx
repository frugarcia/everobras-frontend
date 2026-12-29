import type {ReactNode} from "react";
import {IconAlertTriangle} from "@tabler/icons-react";

/** Aviso que no bloquea: algo que conviene revisar. */
export default function Notice({children}: {children: ReactNode}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">{children}</div>
    </div>
  );
}
