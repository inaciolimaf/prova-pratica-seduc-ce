import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { isNotGenerated } from "./topic";

/**
 * A generated text of a topic: `query` reads the cached one (null while nobody has generated it), `mutation`
 * generates it (the model may take a minute) and puts the answer in the cache.
 */
export function useGenerated<T>(key: QueryKey, fetchCached: () => Promise<T>, generate: () => Promise<T>) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      fetchCached().catch((error: unknown) => {
        if (isNotGenerated(error)) return null;
        throw error;
      }),
  });
  const mutation = useMutation({
    mutationFn: generate,
    onSuccess: (data) => client.setQueryData(key, data),
  });
  return { query, mutation };
}
