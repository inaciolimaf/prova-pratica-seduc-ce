import { useState } from "react";
import type { AdminUser } from "../../api/accounts-types";
import { errorMessage } from "../../api/client";
import { Button } from "../../components/ui";
import { generatePassword, passwordError } from "../../lib/password";
import { PasswordField } from "./PasswordField";
import { PasswordHandout } from "./PasswordHandout";
import { FormAlert } from "./messages";
import { useResetPassword } from "./hooks";

interface ResetProps {
  user: AdminUser;
  onStatus: (message: string) => void;
  onDone: () => void;
  onCancel: () => void;
}

/** A new initial password for one person: typed or generated, copied to send. They change it at the next sign-in. */
export function ResetPanel({ user, onStatus, onDone, onCancel }: ResetProps) {
  const reset = useResetPassword();
  const [password, setPassword] = useState("");
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const rule = passwordError(password);
    setError(rule);
    if (rule) return;
    reset.mutate(
      { id: user.id, password },
      {
        onSuccess: () => {
          onStatus(`Senha de ${user.name} redefinida. Ela troca a senha no próximo acesso.`);
          onDone();
        },
      },
    );
  };

  return (
    <form
      className="grid gap-4"
      noValidate
      aria-label={`Redefinir a senha de ${user.name}`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <PasswordField
        label={`Nova senha inicial para ${user.name}`}
        hint="Envie esta senha à pessoa. Ela precisará trocá-la no próximo acesso."
        value={password}
        onChange={(value) => {
          setGenerated(false);
          setPassword(value);
        }}
        autoComplete="off"
        error={error}
        onGenerate={() => {
          setPassword(generatePassword());
          setGenerated(true);
        }}
        copyable
      />
      {generated && password !== "" && <PasswordHandout password={password} />}
      {reset.isError && <FormAlert message={errorMessage(reset.error)} />}
      <div className="flex flex-wrap gap-2">
        {/* Outline: "Novo usuário" stays the screen's one solid action, even with this panel open. */}
        <Button type="submit" variant="outline" loading={reset.isPending}>
          Salvar nova senha
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
