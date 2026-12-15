import React from "react";
import { Link } from "react-router-dom";

/**
 * Značka Smyjemeto (logo A „Střecha v kapce“): bílá kapka se střechou a malou kapkou jako dveřmi
 * na zaobleném odznaku modrá → navy. Stejný symbol jako na webu (src/novy-design/shell.json).
 */
export function LogoMark({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="smyjemeto.cz">
      <defs>
        <linearGradient id="smBadge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0099DB" />
          <stop offset="1" stopColor="#0A1F33" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#smBadge)" />
      <g transform="translate(20 20.4) scale(.6) translate(-24 -24.6)">
        <path d="M22.7 5.2Q24 3.6 25.3 5.2C30.4 11.4 39 21.6 39 29.6A15 15 0 0 1 9 29.6C9 21.6 17.6 11.4 22.7 5.2Z" fill="#ffffff" />
        <path d="M14.8 31.6L24 23.4l9.2 8.2" fill="none" stroke="#0099DB" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 30.4c0 0 3.1 3.7 3.1 5.8a3.1 3.1 0 0 1-6.2 0c0-2.1 3.1-5.8 3.1-5.8z" fill="#0099DB" />
      </g>
    </svg>
  );
}

/**
 * Full logo: mark + wordmark. `variant` controls wordmark colour for light vs
 * dark backgrounds. Renders as a Link to "/" unless `as="span"`.
 */
export default function Logo({ className = "", variant = "dark", size = "md", to = "/", as, ...rest }) {
  const markSize = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-11 h-11" : "w-9 h-9";
  const textSize = size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";
  const inkColor = variant === "light" ? "text-white" : "text-ink";

  const inner = (
    <>
      <LogoMark className={markSize} />
      <span className={`font-display font-extrabold ${textSize} ${inkColor}`}>
        smyje<span className="text-blue">meto</span>
        <span className={variant === "light" ? "text-mist/70" : "text-slateMuted"}>.cz</span>
      </span>
    </>
  );

  const cls = `inline-flex items-center gap-2.5 ${className}`;
  if (as === "span") return <span className={cls} {...rest}>{inner}</span>;
  return <Link to={to} className={cls} aria-label="smyjemeto.cz — domů" {...rest}>{inner}</Link>;
}
