import React from "react";
import { Link } from "react-router-dom";

/**
 * Brand mark — pressure-washer nozzle spraying inside a ring (smyjemeto.cz).
 * Sits on a rounded blue badge so it stays legible at small sizes.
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
      {/* ring */}
      <circle cx="20" cy="20" r="10.5" fill="none" stroke="#ffffff" strokeWidth="2.3" opacity="0.95" />
      {/* nozzle / lance */}
      <rect x="22.6" y="8.4" width="3.4" height="10" rx="1.7" fill="#ffffff" transform="rotate(38 24.3 13.4)" />
      {/* spray fan */}
      <g stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round">
        <line x1="20" y1="20" x2="11.5" y2="22.5" />
        <line x1="20" y1="20" x2="12" y2="26" />
        <line x1="20" y1="20" x2="14" y2="29" />
      </g>
      {/* droplets */}
      <circle cx="10.8" cy="20.6" r="1.2" fill="#22D3EE" />
      <circle cx="12.6" cy="29.6" r="1" fill="#22D3EE" />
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
