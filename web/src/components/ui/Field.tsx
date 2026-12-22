import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

interface FieldShellProps {
  label: string;
  hint?: ReactNode;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  className?: string;
}

/** A label above its control, the hint under the label and linked to it (`aria-describedby`). */
function FieldShell({ label, hint, children, className = "" }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[0.9rem] font-bold text-ink">
        {label}
      </label>
      {hint && (
        <span id={hintId} className="text-[0.84rem] text-muted">
          {hint}
        </span>
      )}
      {children(id, hintId)}
    </div>
  );
}

const CONTROL =
  "w-full rounded-lg border border-line bg-board px-3 py-2 font-body text-ink placeholder:text-muted " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: ReactNode;
}

export function TextAreaField({ label, hint, className, ...rest }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          rows={3}
          className={`${CONTROL} min-h-[70px] resize-y ${className ?? ""}`}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
}

export function TextField({ label, hint, className, ...rest }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => (
        <input
          id={id}
          type="text"
          aria-describedby={describedBy}
          className={`${CONTROL} min-h-11 ${className ?? ""}`}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: ReactNode;
}

export function SelectField({ label, hint, className, children, ...rest }: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint}>
      {(id, describedBy) => (
        <select
          id={id}
          aria-describedby={describedBy}
          className={`${CONTROL} min-h-11 ${className ?? ""}`}
          {...rest}
        >
          {children}
        </select>
      )}
    </FieldShell>
  );
}

/** A checkbox with its label beside it: the whole label is the click target. */
export function CheckField({
  label,
  hint,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center gap-2">
      <input
        id={id}
        type="checkbox"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="size-5 accent-marker focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        {...rest}
      />
      <label htmlFor={id} className="cursor-pointer text-[0.95rem] text-ink">
        {label}
        {hint && (
          <span id={`${id}-hint`} className="block text-[0.84rem] text-muted">
            {hint}
          </span>
        )}
      </label>
    </div>
  );
}
