import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { errorMessage } from "../api/client";
import { Button, Callout } from "./ui";

/** Grey bars in the shape of the rows that are coming, for a list whose shape is known (never a spinner for a list). */
export function SkeletonRows({
  rows = 3,
  label,
  children,
}: {
  rows?: number;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="grid gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="skeleton-breath grid gap-2 border-b border-line py-3">
            <div className="h-4 w-1/3 rounded bg-line" />
            <div className="h-3.5 w-2/3 rounded bg-line" />
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Three marker dots in turn while a screen or a region loads: the one motion that loops. */
export function Loading({ text = "Carregando…" }: { text?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-6 text-muted">
      <span aria-hidden className="flex gap-1">
        <span className="loading-dot size-2 rounded-full bg-marker" />
        <span className="loading-dot size-2 rounded-full bg-marker" />
        <span className="loading-dot size-2 rounded-full bg-marker" />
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
    <Callout tone="red" role="alert">
      <div>
        <p>{errorMessage(error)}</p>
        {onRetry && (
          <Button variant="outline" className="mt-3" onClick={onRetry}>
            Tentar de novo
          </Button>
        )}
      </div>
    </Callout>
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
