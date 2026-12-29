import {toast} from "sonner";
import {getErrorMessage} from "@/lib/errors";
import useModalStore from "@/store/useModalStore";

/** Pide confirmación, borra y avisa del resultado. */
export function useConfirmDelete() {
  const handleLaunchModal = useModalStore((state) => state.handleLaunchModal);
  return ({
    title,
    text,
    description,
    onConfirm,
  }: {
    title: string;
    text: string;
    description?: string;
    onConfirm: () => Promise<unknown>;
  }) =>
    handleLaunchModal({
      title,
      text,
      description,
      subText: "Esta acción no se podrá deshacer.",
      type: "delete",
      promise: async () => {
        try {
          await onConfirm();
          toast.success("Registro eliminado correctamente");
        } catch (err) {
          toast.error(getErrorMessage(err, "Error al eliminar el registro"));
        }
      },
    });
}
