import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button, Card, TextField } from "../../components/ui";
import { CHANGE_PASSWORD_PATH, safeReturnPath } from "../../lib/session";
import { FormAlert, loginErrorMessage } from "./messages";
import { PasswordField } from "./PasswordField";
import { useLogin } from "./hooks";

/** `/entrar`: e-mail and password. After signing in, the forced password change comes first, then the `voltar` page. */
export function LoginScreen({ voltar }: { voltar?: string }) {
  const router = useRouter();
  const login = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (account) => {
          const target = account.mustChangePassword ? CHANGE_PASSWORD_PATH : (safeReturnPath(voltar) ?? "/");
          void router.history.push(target);
        },
      },
    );
  };

  return (
    <div className="mx-auto flex max-w-[440px] flex-col gap-5 pt-6">
      <div>
        <h1 className="font-display text-[1.7rem] font-extrabold">Entrar</h1>
        <p className="mt-1 text-muted">
          Entre com seu e-mail e sua senha. Quem cria a conta é o administrador.
        </p>
      </div>
      <Card>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <TextField
            label="E-mail"
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <PasswordField
            label="Senha"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
          {login.isError && <FormAlert message={loginErrorMessage(login.error)} />}
          <Button type="submit" variant="primary" loading={login.isPending} disabled={!email || !password}>
            Entrar
          </Button>
        </form>
      </Card>
    </div>
  );
}
