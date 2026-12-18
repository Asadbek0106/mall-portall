import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "sm";
  /** Shows a spinner, keeps the width, and blocks a second click (no double save). */
  loading?: boolean;
  loadingLabel?: string;
};

/** One button for the whole admin. Use primary once per screen (the main action); danger only for deleting. */
export default function Button({ variant = "secondary", size = "md", loading = false, loadingLabel, className, children, disabled, type = "button", ...rest }: Props) {
  const classes = ["btn", `btn--${variant}`, size === "sm" ? "btn--sm" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <span className="spinner" aria-hidden="true" />}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}
