import {Link} from "react-router-dom";
import ItemCard from "@/components/ItemCard";
import Notice from "@/components/Notice";
import SectionTitle from "@/components/SectionTitle";
import {Card, CardContent} from "@/components/ui/card";
import {CUSTOMER_TYPE_LABEL, type CustomerDetail} from "@/lib/customers";
import {formatAudit, formatDay} from "@/lib/dates";

export default function CustomerDataTab({customer}: {customer: CustomerDetail}) {
  return (
    <div className="flex flex-col gap-6">
      {customer.missingBillingData.length > 0 ? (
        <Notice>
          Cliente provisional. Falta para facturar: {customer.missingBillingData.join(", ")}.
        </Notice>
      ) : null}
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <ItemCard label="Código" value={customer.code} />
            <ItemCard label="Nombre o razón social" value={customer.name} />
            <ItemCard label="Nombre comercial" value={customer.commercialName || "—"} />
            <ItemCard label="Tipo de cliente" value={CUSTOMER_TYPE_LABEL[customer.type]} />
            <ItemCard label="NIF / DNI / NIE" value={customer.cif || "—"} />
            <ItemCard label="Domicilio fiscal" value={customer.address || "—"} />
            <ItemCard label="Código postal" value={customer.postalCode || "—"} />
            <ItemCard label="Localidad" value={customer.city || "—"} />
            <ItemCard label="Provincia" value={customer.province || "—"} />
            <ItemCard label="País" value={customer.country} />
            <ItemCard label="Teléfono" value={customer.phone || "—"} />
            <ItemCard label="Correo electrónico" value={customer.email || "—"} />
            <ItemCard label="Página web" value={customer.website || "—"} />
            <ItemCard label="Fecha de alta" value={formatDay(customer.createdAt)} />
          </div>
          {customer.notes ? (
            <ItemCard
              label="Observaciones"
              value={<span className="whitespace-pre-wrap">{customer.notes}</span>}
            />
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <SectionTitle title={`Obras (${customer.projects.length})`} />
        {customer.projects.length > 0 ? (
          <ul className="flex flex-col gap-1 text-sm">
            {customer.projects.map((project) => (
              <li key={project.id}>
                <Link
                  to={`/mantenimiento/obras/${project.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {project.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Todavía no tiene obras.</p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Creado: {formatAudit(customer.createdAt, customer.createdBy)} · Última modificación:{" "}
        {formatAudit(customer.updatedAt, customer.updatedBy)}
      </p>
    </div>
  );
}
