import { useRouter } from "@tanstack/react-router";
import { Card } from "../../components/ui";
import { PasswordChangeForm } from "./PasswordChangeForm";

/** `/trocar-senha`: the first thing a person does after an admin creates or resets their account. */
export function ChangePasswordScreen() {
  const router = useRouter();
  return (
    <div className="mx-auto flex max-w-[440px] flex-col gap-5 pt-6">
      <div>
        <h1 className="font-display text-[1.7rem] font-extrabold">Troque sua senha</h1>
        <p className="mt-1 text-muted">
          A senha inicial foi criada pelo administrador. Escolha uma senha só sua para continuar.
        </p>
      </div>
      <Card>
        <PasswordChangeForm submitLabel="Salvar nova senha" onDone={() => void router.history.push("/")} />
      </Card>
    </div>
  );
}
