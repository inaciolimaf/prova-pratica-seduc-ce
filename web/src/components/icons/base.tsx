import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { title?: string };

/**
 * The product's icon grid (spec 04 §10, item 7): 24 px, a 1.75 px round stroke like a marker line, no fill. An icon
 * is decorative (`aria-hidden`) unless it has a `title`, which is then its name.
 */
export function Icon({
  title,
  children,
  className = "size-5",
  ...rest
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      {...rest}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}
