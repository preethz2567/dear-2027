"use client";

import { useState } from "react";
import Image from "next/image";

interface StickerProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}

export function Sticker({
  src,
  alt,
  width,
  height,
  className = "",
  imageClassName = "",
  priority = false,
}: StickerProps) {
  const [wiggling, setWiggling] = useState(false);

  function triggerWiggle() {
    setWiggling(false);
    requestAnimationFrame(() => {
      setWiggling(true);
    });
  }

  return (
    <button
      type="button"
      onClick={triggerWiggle}
      onAnimationEnd={() => setWiggling(false)}
      aria-label={alt}
      className={`cursor-pointer select-none bg-transparent p-0 border-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E1B18] ${
        wiggling ? "animate-sticker-wiggle" : ""
      } ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        className={`pointer-events-none block ${imageClassName}`}
      />
    </button>
  );
}
