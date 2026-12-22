import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { errorMessage } from "../api/client";
import { Button } from "./ui";

/** Three dots pulsing in turn while a screen or a region loads. */
export function Loading({ text = "Carregando…" }: { text?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-6 text-muted">
      <span aria-hidden className="flex gap-1">
        <span className="size-2 animate-pulse rounded-full bg-marker motion-reduce:animate-none" />
        <span className="size-2 animate-pulse rounded-full bg-marker [animation-delay:150ms] motion-reduce:animate-none" />
        <span className="size-2 animate-pulse rounded-full bg-marker [animation-delay:300ms] motion-reduce:animate-none" />
      </span>
      <span>{text}</span>
    </div>
  );
}

/** A region with nothing in it yet: one sentence of what is missing and, when there is one, what to do. */
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-4 text-muted">
      <p className="font-display font-semibold text-ink">{title}</p>
      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}

/** A failure: what went wrong, in Portuguese, and "Tentar de novo" when a retry makes sense. */
export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border-l-4 border-red bg-red-soft p-3 text-ink">
      <p>{errorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" className="mt-3" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}

/** The three states of a query in one place: loading, error with a retry, and the data. */
export function QueryView<T>({
  query,
  loading,
  children,
}: {
  query: UseQueryResult<T>;
  loading?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <>{loading ?? <Loading />}</>;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  return <>{children(query.data)}</>;
}
