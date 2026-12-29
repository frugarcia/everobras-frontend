import AppTabs from "@/components/AppTabs";
import TitleSegment from "@/components/TitleSegment";
import CatalogSection from "./CatalogSection";

/** Listas que se amplían sin tocar el programa. */
export default function SettingsPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <TitleSegment path="/mantenimiento/configuracion" />
      <AppTabs
        tabs={[
          {
            value: "funciones",
            label: "Funciones",
            content: (
              <CatalogSection
                kind="WORKER_FUNCTION"
                title="Funciones de los operarios"
                description="La función no sustituye la autorización, el permiso o la formación exigibles."
                addLabel="Añadir función"
              />
            ),
          },
          {
            value: "categorias",
            label: "Categorías",
            content: (
              <CatalogSection
                kind="WORKER_CATEGORY"
                title="Categorías profesionales"
                addLabel="Añadir categoría"
              />
            ),
          },
          {
            value: "contratos",
            label: "Tipos de contrato",
            content: (
              <CatalogSection
                kind="CONTRACT_TYPE"
                title="Tipos de contrato"
                addLabel="Añadir tipo de contrato"
              />
            ),
          },
        ]}
      />
    </div>
  );
}
