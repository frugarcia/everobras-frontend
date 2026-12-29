import {useState} from "react";
import {IconListDetails, IconPlus} from "@tabler/icons-react";
import {toast} from "sonner";
import {CheckList} from "@/components/CheckField";
import FormModal from "@/components/FormModal";
import {Button} from "@/components/ui/app-button";
import {AppCombobox} from "@/components/ui/app-combobox";
import {AppInput} from "@/components/ui/app-input";
import {useCatalog, useSaveCatalogOption} from "@/hooks/useWorkerQueries";
import {getErrorMessage} from "@/lib/errors";
import type {CatalogKind, CatalogOption} from "@/lib/workers";

/** Alta o cambio de nombre de una opción de una lista ampliable. */
export function CatalogOptionForm({
  kind,
  title,
  item,
  onClose,
  onSaved,
}: {
  kind: CatalogKind;
  title: string;
  item?: CatalogOption | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [error, setError] = useState("");
  const saveMutation = useSaveCatalogOption(kind);

  async function submit() {
    if (!name.trim()) {
      setError("El nombre es obligatorio");
      return;
    }
    try {
      const saved = await saveMutation.mutateAsync({id: item?.id, name: name.trim()});
      onSaved?.(saved.id);
      toast.success("Cambios guardados");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al guardar la opción"));
    }
  }

  return (
    <FormModal
      title={title}
      icon={<IconListDetails size={20} className="text-primary" />}
      isPending={saveMutation.isPending}
      onCancel={onClose}
      onSubmit={submit}
    >
      <AppInput
        label="Nombre"
        isRequired
        autoFocus
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
        isInvalid={Boolean(error)}
        errorMessage={error}
      />
    </FormModal>
  );
}

const toOptions = (options: CatalogOption[] | undefined) =>
  (options ?? []).map((option) => ({value: option.id, label: option.name}));

/** Elegir una opción de una lista, con alta desde el propio desplegable. */
export function CatalogSelect({
  kind,
  label,
  createLabel,
  value,
  onChange,
}: {
  kind: CatalogKind;
  label: string;
  createLabel: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const {data} = useCatalog(kind);
  return (
    <AppCombobox
      label={label}
      options={toOptions(data)}
      value={value}
      onChange={onChange}
      emptyMessage="Todavía no hay opciones"
      createLabel={createLabel}
      renderCreateForm={(close) => (
        <CatalogOptionForm kind={kind} title={createLabel} onClose={close} onSaved={onChange} />
      )}
    />
  );
}

/** Marcar varias opciones de una lista; se pueden añadir nuevas sin salir. */
export function CatalogCheckList({
  kind,
  label,
  value,
  onChange,
}: {
  kind: CatalogKind;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const {data} = useCatalog(kind);
  const saveMutation = useSaveCatalogOption(kind);
  const [name, setName] = useState("");

  async function add() {
    if (!name.trim()) return;
    try {
      const saved = await saveMutation.mutateAsync({name: name.trim()});
      onChange([...value, saved.id]);
      setName("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error al añadir la opción"));
    }
  }

  return (
    <CheckList
      label={label}
      options={toOptions(data)}
      value={value}
      onChange={onChange}
      footer={
        <div className="flex items-end gap-2 border-t pt-3">
          <AppInput
            aria-label="Añadir otra opción"
            placeholder="Añadir otra…"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              // Enter añade la opción, no envía la ficha entera.
              if (event.key !== "Enter") return;
              event.preventDefault();
              void add();
            }}
          />
          <Button
            variant="outline"
            isDisabled={!name.trim() || saveMutation.isPending}
            startContent={<IconPlus size={16} />}
            onPress={() => void add()}
          >
            Añadir
          </Button>
        </div>
      }
    />
  );
}
