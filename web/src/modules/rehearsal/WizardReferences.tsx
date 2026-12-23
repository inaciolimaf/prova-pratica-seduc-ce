import { useQuery } from "@tanstack/react-query";
import { fetchSubjectReferences } from "../../api/training";
import { Empty, Loading, QueryView } from "../../components/States";
import { Button } from "../../components/ui";

/** The curated references of the subject, to pick from (the references question of the wizard). */
export function WizardReferences({ subject, onAdd }: { subject: string; onAdd: (citation: string) => void }) {
  const references = useQuery({
    queryKey: ["references", subject],
    queryFn: () => fetchSubjectReferences(subject),
  });
  return (
    <section aria-label="Referências desta disciplina" className="flex flex-col gap-2">
      <p className="font-bold">Referências reais desta disciplina</p>
      <QueryView query={references} loading={<Loading text="Carregando referências…" />}>
        {(list) =>
          list.length === 0 ? (
            <Empty title="Não há referências cadastradas para esta disciplina." />
          ) : (
            <ul className="flex flex-col gap-2">
              {list.map((reference) => (
                <li key={reference.id} className="flex flex-wrap items-start gap-2">
                  <span className="min-w-0 flex-1">{reference.citation}</span>
                  <Button
                    className="min-h-8 px-2.5 py-1 text-[0.8rem]"
                    aria-label={`Adicionar: ${reference.citation}`}
                    onClick={() => onAdd(reference.citation)}
                  >
                    Adicionar
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </section>
  );
}
