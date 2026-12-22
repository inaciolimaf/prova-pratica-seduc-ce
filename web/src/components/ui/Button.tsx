import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "outline" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Shows a spinner and disables the button while the request it starts is running. */
  loading?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-marker text-on-marker border-marker hover:brightness-110",
  outline: "bg-board text-ink border-edge hover:bg-marker-soft",
  danger: "bg-red text-on-red border-red hover:brightness-110",
};

/** The class of a button, for a link that must look like one. */
export function buttonClass(variant: ButtonVariant = "outline", className = ""): string {
  return (
    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2 " +
    "font-body text-[0.93rem] font-bold whitespace-nowrap transition-[background-color,filter] select-none " +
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
