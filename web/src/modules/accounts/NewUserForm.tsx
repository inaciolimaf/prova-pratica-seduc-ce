import { useState, type FormEvent } from "react";
import { errorMessage } from "../../api/client";
import { Sheet } from "../../components/board";
import { Button, SelectField, TextField } from "../../components/ui";
import { generatePassword } from "../../lib/password";
import { useCreateUser } from "./hooks";
import { ROLE_LABEL } from "./labels";
import { FormAlert } from "./messages";
import { PasswordField } from "./PasswordField";
import { PasswordHandout } from "./PasswordHandout";
import { checkNewUser, EMPTY_NEW_USER, type NewUserErrors, type NewUserValues } from "./rules";

/**
 * "Novo usuário": name, e-mail, an initial password the admin types or generates and then sends, and the role. The
 * new person must change the password at the first sign-in.
 */
export function NewUserForm({ onCreated }: { onCreated: (name: string) => void }) {
  const create = useCreateUser();
  const [values, setValues] = useState<NewUserValues>(EMPTY_NEW_USER);
  const [errors, setErrors] = useState<NewUserErrors>({});
  /** The password was generated (not typed): it is shown on the sheet in the hand face, to pass on. */
  const [generated, setGenerated] = useState(false);

  const set = <K extends keyof NewUserValues>(key: K, value: NewUserValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = checkNewUser(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const name = values.name.trim();
    create.mutate(
      { name, email: values.email.trim(), password: values.password, role: values.role },
      {
        onSuccess: () => {
          setValues(EMPTY_NEW_USER);
          setErrors({});
          setGenerated(false);
          onCreated(name);
        },
      },
    );
  };

  return (
    <Sheet title="Novo usuário" titleId="novo-usuario" magnet="blue" snap>
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <TextField
          label="Nome"
          name="name"
          autoComplete="off"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          error={errors.name ?? null}
        />
        <TextField
          label="E-mail"
          name="email"
          type="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={values.email}
          onChange={(event) => set("email", event.target.value)}
          error={errors.email ?? null}
        />
        <PasswordField
          label="Senha inicial"
          hint="A pessoa troca esta senha no primeiro acesso. Digite ou gere uma senha e passe-a à pessoa por fora do sistema."
          value={values.password}
          onChange={(value) => {
            setGenerated(false);
            set("password", value);
          }}
          autoComplete="off"
          error={errors.password}
          onGenerate={() => {
            set("password", generatePassword());
            setGenerated(true);
          }}
          copyable
        />
        {generated && values.password !== "" && <PasswordHandout password={values.password} />}
        <SelectField
          label="Tipo de conta"
          name="role"
          value={values.role}
          onChange={(event) => set("role", event.target.value as NewUserValues["role"])}
        >
          <option value="user">{ROLE_LABEL.user}</option>
          <option value="admin">{ROLE_LABEL.admin}</option>
        </SelectField>
        {create.isError && <FormAlert message={errorMessage(create.error)} />}
        <div>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Criar usuário
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
