import { useIsMutating, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { isNotGenerated } from "./topic";

/**
 * A generated text of a topic: `query` reads the cached one (null while nobody has generated it), `mutation`
 * generates it (the model may take a minute) and puts the answer in the cache. `pending` is true while a generation
 * of this topic runs, even when the screen that started it was unmounted (a tab switch): the mutation has a key per
 * topic, so the screen that comes back sees it and does not offer a second generation.
 */
export function useGenerated<T>(key: QueryKey, fetchCached: () => Promise<T>, generate: () => Promise<T>) {
  const client = useQueryClient();
  const mutationKey = [...key, "generate"];
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      fetchCached().catch((error: unknown) => {
        if (isNotGenerated(error)) return null;
        throw error;
      }),
  });
  const mutation = useMutation({
    mutationKey,
    mutationFn: generate,
    onSuccess: (data) => client.setQueryData(key, data),
  });
  const pending = useIsMutating({ mutationKey }) > 0;
  return { query, mutation, pending };
}
