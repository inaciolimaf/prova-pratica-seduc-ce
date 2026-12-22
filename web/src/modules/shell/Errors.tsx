import { Link } from "@tanstack/react-router";
import { ErrorView } from "../../components/States";
import { buttonClass } from "../../components/ui";

/** A screen that failed to load or to render: what went wrong and a retry. */
export function RouteError({ error, reset }: { error: unknown; reset?: () => void }) {
  return (
    <div className="mx-auto max-w-[820px] px-4 py-10">
      <ErrorView error={error} onRetry={reset} />
    </div>
  );
}

/** Any path that is not one of the four tabs. */
export function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4 py-10">
      <h1 className="text-[1.7rem] font-extrabold">Página não encontrada</h1>
      <p className="text-muted">O endereço não existe. Use as abas do topo para voltar.</p>
      <Link to="/" className={buttonClass("primary")}>
        Ir para Como funciona
      </Link>
    </div>
  );
}
