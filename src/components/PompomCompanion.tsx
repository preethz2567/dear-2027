"use client";

import { useState } from "react";
import Image from "next/image";
import { MASCOT_NAME } from "@/lib/constants";

const POMPOM_LINES = [
  "Keeping your letters safe in my satchel!",
  "Counting down the days for you!",
  "Past you left something sweet here.",
  "Hop, hop! Your 2027 mail is stamped.",
  "See you in your inbox soon!",
] as const;

interface PompomCompanionProps {
  returnMessage: string;
}

export function PompomCompanion({ returnMessage }: PompomCompanionProps) {
  const [lineIndex, setLineIndex] = useState<number | null>(null);
  const [hopKey, setHopKey] = useState(0);

  function handleTap() {
    setHopKey((prev) => prev + 1);
    setLineIndex((prev) =>
      prev === null ? 0 : (prev + 1) % POMPOM_LINES.length
    );
  }

  return (
    <section
      aria-label={`${MASCOT_NAME} status`}
      className="flex w-full items-center gap-4 border-[3px] border-[#23395D] bg-[#F2F7FC] px-4 py-3 shadow-[4px_4px_0_#23395D] sm:px-6"
    >
      <button
        type="button"
        onClick={handleTap}
        aria-label={`Tap ${MASCOT_NAME}`}
        className="shrink-0 cursor-pointer rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23395D]"
      >
        <Image
          key={hopKey}
          src="/stickers/hero-bunny.png"
          alt={`${MASCOT_NAME} the bunny`}
          width={96}
          height={153}
          className={`h-20 w-auto select-none sm:h-24 ${
            hopKey > 0 ? "animate-pompom-hop" : ""
          }`}
        />
      </button>

      <div className="min-w-0 flex-1 text-left">
        <p className="font-display text-2xl leading-tight text-[#23395D]">
          {returnMessage}
        </p>
        <p
          aria-live="polite"
          className="mt-1 font-sans text-sm font-semibold text-[#1E1B18]"
        >
          {lineIndex !== null
            ? POMPOM_LINES[lineIndex]
            : `Tap ${MASCOT_NAME} to say hi!`}
        </p>
      </div>
    </section>
  );
}
