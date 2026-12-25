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
  /**
   * The error of the field, under the control. `null` reserves the line with nothing in it, so the control does not
   * jump when an error appears; `undefined` (no error prop at all) reserves nothing.
   */
  error?: string | null;
  children: (id: string, describedBy: string | undefined, invalid: true | undefined) => ReactNode;
  className?: string;
}

/** A label above its control, the hint under the label and linked to it; the error under the control. */
function FieldShell({ label, hint, error, children, className = "" }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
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
      {children(id, describedBy, error ? true : undefined)}
      {error !== undefined && (
        <span id={errorId} className="min-h-[1lh] text-[0.88rem] font-bold text-red">
          {error}
        </span>
      )}
    </div>
  );
}

const CONTROL =
  "w-full rounded-lg border border-edge bg-board px-3 py-2 font-body text-base text-ink placeholder:text-muted " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

export function TextAreaField({ label, hint, error, className, ...rest }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      {(id, describedBy, invalid) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid}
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
  error?: string | null;
}

export function TextField({ label, hint, error, className, ...rest }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      {(id, describedBy, invalid) => (
        <input
          id={id}
          type="text"
          aria-describedby={describedBy}
          aria-invalid={invalid}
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
  error?: string | null;
}

export function SelectField({ label, hint, error, className, children, ...rest }: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error}>
      {(id, describedBy, invalid) => (
        <select
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid}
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
