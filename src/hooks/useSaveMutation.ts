import {useMutation, useQueryClient} from "@tanstack/react-query";

/** Mutación que, al terminar bien, refresca las consultas con esos prefijos. */
export function useSaveMutation<TData, TResult = unknown>(
  mutationFn: (data: TData) => Promise<TResult>,
  ...prefixes: string[]
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      for (const prefix of prefixes) qc.invalidateQueries({queryKey: [prefix]});
    },
  });
}
