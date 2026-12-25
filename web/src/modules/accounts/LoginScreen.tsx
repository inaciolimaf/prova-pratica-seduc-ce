import { useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { Board, BoardBody, BoardHeader, Ledge } from "../../components/board";
import { Button, TextField } from "../../components/ui";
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
  /** Seconds left before the server accepts another sign-in (after a 429). The button waits for them. */
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (account) => {
          const target = account.mustChangePassword ? CHANGE_PASSWORD_PATH : (safeReturnPath(voltar) ?? "/");
          void router.history.push(target);
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 429)
            setWait(Math.max(1, Math.ceil(error.retryAfter ?? 60)));
        },
      },
    );
  };

  const missing = email === "" || password === "";

  return (
    <Board>
      <BoardHeader dateline="Prova prática SEDUC-CE 2026" title="Entrar" />
      <BoardBody>
        <form onSubmit={submit} className="grid gap-5" noValidate>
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
          <div className="grid gap-2">
            <Button type="submit" variant="primary" loading={login.isPending} disabled={missing || wait > 0}>
              Entrar
            </Button>
            {wait > 0 ? (
              <p className="text-small text-muted">Tente de novo em {wait} s.</p>
            ) : (
              missing && <p className="text-small text-muted">Preencha o e-mail e a senha para entrar.</p>
            )}
          </div>
        </form>
      </BoardBody>
      <Ledge>Entre com seu e-mail e sua senha. Quem cria a conta é o administrador.</Ledge>
    </Board>
  );
}
