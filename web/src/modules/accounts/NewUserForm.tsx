import { useState, type FormEvent } from "react";
import { errorMessage } from "../../api/client";
import { Button, Card, SelectField, TextField } from "../../components/ui";
import { generatePassword } from "../../lib/password";
import { useCreateUser } from "./hooks";
import { ROLE_LABEL } from "./labels";
import { FormAlert } from "./messages";
import { PasswordField } from "./PasswordField";
import { checkNewUser, EMPTY_NEW_USER, type NewUserErrors, type NewUserValues } from "./rules";

/**
 * "Novo usuário": name, e-mail, an initial password the admin types or generates and then sends, and the role. The
 * new person must change the password at the first sign-in.
 */
export function NewUserForm({ onCreated }: { onCreated: (name: string) => void }) {
  const create = useCreateUser();
  const [values, setValues] = useState<NewUserValues>(EMPTY_NEW_USER);
  const [errors, setErrors] = useState<NewUserErrors>({});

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
          onCreated(name);
        },
      },
    );
  };

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <h2 className="font-display text-[1.2rem] font-bold">Novo usuário</h2>
        <TextField
          label="Nome"
          name="name"
          autoComplete="off"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          aria-invalid={errors.name ? true : undefined}
          hint={errors.name && <span className="font-bold text-red">{errors.name}</span>}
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
          aria-invalid={errors.email ? true : undefined}
          hint={errors.email && <span className="font-bold text-red">{errors.email}</span>}
        />
        <PasswordField
          label="Senha inicial"
          hint="A pessoa troca esta senha no primeiro acesso. Você pode digitar ou gerar uma e enviar a ela."
          value={values.password}
          onChange={(value) => set("password", value)}
          autoComplete="off"
          error={errors.password}
          onGenerate={() => set("password", generatePassword())}
          copyable
        />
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
    </Card>
  );
}
