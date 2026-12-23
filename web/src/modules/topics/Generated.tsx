import type { ReactNode } from "react";
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import { Empty, ErrorView, Loading } from "../../components/States";
import { Button } from "../../components/ui";

export const GENERATING_TEXT = "A IA está preparando… leva até 1 minuto";

interface GeneratedProps<T> {
  query: UseQueryResult<T | null>;
  mutation: UseMutationResult<T, unknown, void>;
  explanation: string;
  buttonLabel: string;
  children: (data: T) => ReactNode;
}

/**
 * The three cases of a generated text: read it from the cache (`query`), or, when nobody has generated it (a 404
 * `not-generated`, which the query answers with null), offer the button that generates it. While the model works
 * the screen says so; a failure is shown in Portuguese with a retry.
 */
export function Generated<T>({ query, mutation, explanation, buttonLabel, children }: GeneratedProps<T>) {
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  if (mutation.isPending) return <Loading text={GENERATING_TEXT} />;
  const data = query.data ?? null;
  if (data !== null) return <>{children(data)}</>;
  return (
    <div className="flex flex-col gap-3">
      <Empty title="Esta parte ainda não foi gerada.">
        <p>{explanation}</p>
      </Empty>
      {mutation.isError && <ErrorView error={mutation.error} onRetry={() => mutation.mutate()} />}
      <div>
        <Button variant="primary" onClick={() => mutation.mutate()}>
          {buttonLabel}
        </Button>
      </div>
    </div>
  );
}
