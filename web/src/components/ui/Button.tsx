import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "outline" | "danger" | "quiet";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Shows a spinner and disables the button while the request it starts is running. */
  loading?: boolean;
}

/**
 * The one solid block of a screen is green (spec 04 §3); blue is the candidate's own writing, never an action.
 * A destructive action takes the secondary style in red ink (frontend-standard, craft.md). `quiet` is a text
 * action inside a row or a sentence: underlined ink, the same 44 px target.
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-go text-on-go border-go hover:brightness-110 active:brightness-95",
  outline: "bg-board text-ink border-edge hover:bg-marker-soft active:brightness-95",
  danger: "bg-board text-red border-red hover:bg-red-soft active:brightness-95",
  quiet:
    "border-transparent bg-transparent px-1.5 text-ink underline decoration-edge underline-offset-4 hover:decoration-ink",
};

/** The class of a button, for a link that must look like one. */
export function buttonClass(variant: ButtonVariant = "outline", className = ""): string {
  return (
    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 " +
    "font-body text-[0.95rem] font-bold whitespace-nowrap transition-[background-color,filter] select-none " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus " +
    "disabled:cursor-not-allowed disabled:opacity-50 " +
    `${VARIANTS[variant]} ${className}`
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "outline",
    loading = false,
    className = "",
    disabled,
    children,
    type = "button",
    onClick,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-variant={variant}
      aria-busy={loading || undefined}
      // While loading the button keeps the focus (a disabled button drops it to the page): the click is ignored.
      aria-disabled={loading || undefined}
      disabled={disabled}
      className={buttonClass(variant, className)}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  );
});
