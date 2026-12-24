import { useId, useState } from "react";
import { copyText } from "../../lib/clipboard";
import { Button } from "../../components/ui";

export interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password" | "off";
  error?: string | null;
  /** Hidden while an error shows: the error already says the rule, so the two never repeat each other. */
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

const TOGGLE =
  "absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded-md border border-edge bg-board px-2.5 py-1 " +
  "font-body text-[0.86rem] font-bold text-ink hover:bg-marker-soft " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * A password typed in a field. "Mostrar senha" sits inside the field, at its right edge (a button, not a hover), and
 * the error sits under the field and is linked to it. An admin's field may also generate a password and copy it.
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
  const showHint = hint && !error ? hint : undefined;
  const describedBy = [showHint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  const copy = async () => {
    const ok = await copyText(value);
    setCopied(ok ? "Senha copiada." : "Não foi possível copiar. Selecione o texto e copie.");
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[0.9rem] font-bold text-ink">
        {label}
      </label>
      {showHint && (
        <span id={`${id}-hint`} className="text-[0.84rem] text-muted">
          {showHint}
        </span>
      )}
      <div className="relative">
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
          className={`${CONTROL} pr-32`}
        />
        <button type="button" aria-pressed={shown} className={TOGGLE} onClick={() => setShown((s) => !s)}>
          {shown ? "Ocultar senha" : "Mostrar senha"}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[0.88rem] font-bold text-red">
          {error}
        </p>
      )}
      {(onGenerate || (copyable && value !== "")) && (
        <div className="flex flex-wrap gap-2">
          {onGenerate && (
            <Button
              variant="outline"
              className="px-3"
              onClick={() => {
                setCopied(null);
                onGenerate();
              }}
            >
              Gerar senha
            </Button>
          )}
          {copyable && value !== "" && (
            <Button variant="outline" className="px-3" onClick={() => void copy()}>
              Copiar
            </Button>
          )}
        </div>
      )}
      <p role="status" className="text-[0.88rem] text-muted">
        {copied ?? ""}
      </p>
    </div>
  );
}
