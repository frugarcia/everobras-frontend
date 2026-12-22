import {Link} from "react-router-dom";
import ItemCard from "@/components/ItemCard";
import type {SalesDeliveryNoteRef} from "./types";

export default function PurchaseAssociation({
  note,
}: {
  note: SalesDeliveryNoteRef;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <ItemCard label="Cliente" value={note.project.customer.name} />
      <ItemCard label="Obra" value={note.project.name} />
      <ItemCard
        label="Albarán de venta"
        value={
          <Link
            to={`/albaranes/${note.id}`}
            className="text-primary underline-offset-4 hover:underline"
          >
            {note.number ?? "Sin número"}
          </Link>
        }
      />
      <ItemCard
        label="Fecha de venta"
        value={new Date(note.date).toLocaleDateString("es-ES")}
      />
    </div>
  );
}
