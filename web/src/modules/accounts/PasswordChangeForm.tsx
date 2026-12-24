import { useState, type FormEvent } from "react";
import { errorMessage } from "../../api/client";
import { Button } from "../../components/ui";
import { passwordError } from "../../lib/password";
import { FormAlert } from "./messages";
import { PasswordField } from "./PasswordField";
import { useChangePassword } from "./hooks";

interface Errors {
  current?: string;
  next?: string;
  confirm?: string;
}

/** The pure rules of the form: a filled current password, a new one of 8 characters, and the same twice. */
export function checkPasswordChange(current: string, next: string, confirm: string): Errors {
  const errors: Errors = {};
  if (current === "") errors.current = "Digite a senha atual.";
  const rule = passwordError(next);
  if (rule) errors.next = rule;
  if (confirm !== next)
    errors.confirm = "As senhas não são iguais. Digite a mesma nova senha nos dois campos.";
  return errors;
}

/**
 * Current password, then the new one twice. Used by the forced change (`/trocar-senha`) and by "Minha conta". The
 * server ends the other sessions on success; the screen tells `onDone` to go on.
 */
export function PasswordChangeForm({ onDone, submitLabel }: { onDone: () => void; submitLabel: string }) {
  const change = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = checkPasswordChange(current, next, confirm);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    change.mutate({ currentPassword: current, newPassword: next }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <PasswordField
        label="Senha atual"
        value={current}
        onChange={setCurrent}
        autoComplete="current-password"
        error={errors.current}
      />
      <PasswordField
        label="Nova senha"
        hint="Use pelo menos 8 caracteres."
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        error={errors.next}
      />
      <PasswordField
        label="Repita a nova senha"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        error={errors.confirm}
      />
      {change.isError && <FormAlert message={errorMessage(change.error)} />}
      <div>
        <Button type="submit" variant="primary" className="w-full sm:w-auto" loading={change.isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
