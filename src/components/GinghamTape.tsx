"use client";

import { useState } from "react";

interface GinghamTapeProps {
  className?: string;
}

export function GinghamTape({ className = "" }: GinghamTapeProps) {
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
      aria-label="Pale blue gingham tape"
      className={`cursor-pointer select-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#23395D] ${
        wiggling ? "animate-sticker-wiggle" : ""
      } ${className}`}
    >
      <svg
        viewBox="0 0 160 46"
        aria-hidden="true"
        className="pointer-events-none block h-9 w-auto sm:h-11"
      >
        <defs>
          <pattern
            id="pale-blue-gingham"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <rect width="16" height="16" fill="#F2F7FD" />
            <rect width="16" height="8" fill="#BBD4F0" fillOpacity="0.55" />
            <rect width="8" height="16" fill="#BBD4F0" fillOpacity="0.55" />
            <rect width="8" height="8" fill="#9BBCE4" fillOpacity="0.5" />
          </pattern>
        </defs>
        <path
          d="M8 5 L152 4 L147 12 L154 19 L148 27 L154 34 L149 41 L8 42 L13 34 L6 27 L12 19 L6 12 Z"
          fill="url(#pale-blue-gingham)"
          stroke="#23395D"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
