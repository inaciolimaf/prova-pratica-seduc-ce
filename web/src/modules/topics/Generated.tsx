import { useEffect, useRef, useState, type ReactNode } from "react";
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import { Empty, ErrorView, Loading } from "../../components/States";
import { Button } from "../../components/ui";

export const GENERATING_TEXT = "A IA está preparando… leva até 1 minuto";
export const READY_TEXT = "Pronto. O texto está abaixo.";

interface GeneratedProps<T> {
  query: UseQueryResult<T | null>;
  mutation: UseMutationResult<T, unknown, void>;
  /** A generation of this text is running (see `useGenerated`): the button stays and shows it. */
  pending: boolean;
  explanation: string;
  buttonLabel: string;
  children: (data: T) => ReactNode;
}

/**
 * The three cases of a generated text: read it from the cache (`query`), or, when nobody has generated it (a 404
 * `not-generated`, which the query answers with null), offer the button that generates it. While the model works
 * the button stays in place, busy, and a status line says so. When the text arrives the status line announces it
 * and the focus goes to the text. A failure is shown in Portuguese with a retry.
 */
export function Generated<T>({
  query,
  mutation,
  pending,
  explanation,
  buttonLabel,
  children,
}: GeneratedProps<T>) {
  const data = query.data ?? null;
  const [announce, setAnnounce] = useState("");
  const wasPending = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current) return;
    wasPending.current = false;
    if (data !== null) {
      setAnnounce(READY_TEXT);
      resultRef.current?.focus();
    } else {
      setAnnounce("");
    }
  }, [pending, data]);

  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;

  const status = pending ? GENERATING_TEXT : announce;
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-[0.92rem] text-muted">
        {status}
      </p>
      {data !== null && !pending ? (
        <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-4 focus:outline-none">
          {children(data)}
        </div>
      ) : (
        <>
          {/* After a failed generation the text is still not there: the error replaces the empty state, so the screen says one thing. */}
          {mutation.isError && !pending ? (
            <ErrorView error={mutation.error} onRetry={() => mutation.mutate()} />
          ) : (
            <Empty title="Esta parte ainda não foi gerada.">
              <p>{explanation}</p>
            </Empty>
          )}
          <div>
            <Button variant="primary" loading={pending} onClick={() => mutation.mutate()}>
              {pending ? "Gerando…" : buttonLabel}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
