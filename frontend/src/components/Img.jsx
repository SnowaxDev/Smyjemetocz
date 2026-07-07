import React, { useState } from "react";
import { LogoMark } from "./Logo";

/**
 * Image with a branded fallback. If the src is missing or fails to load, it
 * renders a brand-coloured placeholder instead of the browser's broken-image
 * icon — so the site never shows a broken thumbnail.
 */
export default function Img({ src, alt = "", className = "", ...rest }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-blue/10 via-white to-aqua/10 ${className}`}
        role="img"
        aria-label={alt}
      >
        <LogoMark className="w-10 h-10 opacity-30" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
