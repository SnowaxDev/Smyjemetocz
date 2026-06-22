import React from "react";
import { Link } from "react-router-dom";

/**
 * Unified button / CTA primitive for the whole public site.
 *
 * Polymorphic: renders <Link> when `to` is set, <a> when `href` is set,
 * otherwise a <button>. Keeps one source of truth for padding, radius,
 * focus ring and brand variants so CTAs stay consistent everywhere.
 *
 * variant: primary | secondary | light | dark | whatsapp | ghost
 * size:    sm | md | lg
 * glow:    aqua shimmer halo behind the button (signature primary CTA)
 */
const VARIANTS = {
  primary: "bg-blue text-white shadow-water hover:bg-ink",
  secondary: "bg-white border border-line text-ink hover:border-blue hover:text-blue",
  light: "bg-white text-blue shadow-soft hover:bg-ink hover:text-white",
  dark: "bg-ink text-white hover:bg-blue",
  whatsapp: "bg-whatsapp text-white hover:-translate-y-0.5",
  ghost: "text-blue hover:text-ink bg-transparent",
};

const SIZES = {
  sm: "px-5 py-2.5 text-sm",
  md: "px-6 py-3 text-[15px]",
  lg: "px-7 py-4 text-base",
};

export default function Button({
  as,
  to,
  href,
  variant = "primary",
  size = "md",
  glow = false,
  className = "",
  children,
  ...props
}) {
  const base =
    "relative inline-flex items-center justify-center gap-2 rounded-pill font-display font-semibold transition-all " +
    "disabled:opacity-50 disabled:pointer-events-none " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2";

  const cls = `${base} ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${
    glow ? "group" : ""
  } ${className}`.trim();

  const Comp = as || (to ? Link : href ? "a" : "button");
  const extra = {};
  if (to) extra.to = to;
  if (href) extra.href = href;
  if (Comp === "button" && props.type == null) extra.type = "button";

  return (
    <Comp className={cls} {...extra} {...props}>
      {glow && (
        <span
          className="absolute inset-0 rounded-pill bg-aqua/40 blur-xl opacity-70 group-hover:opacity-100 transition-opacity -z-0"
          aria-hidden="true"
        />
      )}
      {glow ? <span className="relative inline-flex items-center gap-2">{children}</span> : children}
    </Comp>
  );
}
