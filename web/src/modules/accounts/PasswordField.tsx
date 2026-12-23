import { useId, useState } from "react";
import { copyText } from "../../lib/clipboard";
import { Button } from "../../components/ui";

export interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password" | "off";
  error?: string | null;
  hint?: string;
  /** Shows "Gerar senha": the admin gets a readable random password to copy and send. */
  onGenerate?: () => void;
  /** Shows "Copiar" beside the value (after a generation). */
  copyable?: boolean;
}

const CONTROL =
  "w-full min-h-11 rounded-lg border border-edge bg-board px-3 py-2 font-body text-ink " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:opacity-50";

/**
 * A password typed in a field: the value can be shown or hidden (a button, not a hover), and the error sits under
 * the field and is linked to it. An admin's field may also generate a password and copy it.
 */
export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  error,
  hint,
  onGenerate,
  copyable = false,
}: PasswordFieldProps) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");

  const copy = async () => {
    const ok = await copyText(value);
    setCopied(ok ? "Senha copiada." : "Não foi possível copiar. Selecione o texto e copie.");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9rem] font-bold text-ink">
        {label}
      </label>
      {hint && (
        <span id={`${id}-hint`} className="text-[0.84rem] text-muted">
          {hint}
        </span>
      )}
      <input
        id={id}
        type={shown ? "text" : "password"}
        value={value}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => {
          setCopied(null);
          onChange(event.target.value);
        }}
        className={CONTROL}
      />
      {error && (
        <p id={`${id}-error`} className="text-[0.88rem] font-bold text-red">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" aria-pressed={shown} onClick={() => setShown((s) => !s)}>
          {shown ? "Ocultar senha" : "Mostrar senha"}
        </Button>
        {onGenerate && (
          <Button
            variant="outline"
            onClick={() => {
              setCopied(null);
              onGenerate();
            }}
          >
            Gerar senha
          </Button>
        )}
        {copyable && value !== "" && (
          <Button variant="outline" onClick={() => void copy()}>
            Copiar
          </Button>
        )}
      </div>
      <p role="status" className="text-[0.88rem] text-muted">
        {copied ?? ""}
      </p>
    </div>
  );
}
