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

const TAP_CARD_COLORS = [
  "bg-[#FFF6D6]",
  "bg-[#FCE8EC]",
  "bg-[#FFFAF0]",
  "bg-[#DCE8F5]",
  "bg-[#E8F4EC]",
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

  const cardBg =
    lineIndex !== null
      ? TAP_CARD_COLORS[lineIndex % TAP_CARD_COLORS.length]
      : "bg-[#F2F7FC]";

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label={`Tap ${MASCOT_NAME}`}
      className={`flex w-full cursor-pointer items-center gap-3 border-[3px] border-[#23395D] ${cardBg} px-3.5 py-2.5 text-left shadow-[4px_4px_0_#23395D] transition-colors duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23395D] motion-reduce:transition-none sm:gap-4 sm:px-6 sm:py-4 sm:shadow-[6px_6px_0_#23395D]`}
    >
      <span className="shrink-0 rounded-xl p-0.5">
        <Image
          key={hopKey}
          src="/stickers/hero-bunny.png"
          alt={`${MASCOT_NAME} the bunny`}
          width={96}
          height={153}
          className={`h-14 w-auto select-none sm:h-20 ${
            hopKey > 0 ? "animate-pompom-hop" : ""
          }`}
        />
      </span>

      <div className="min-w-0 flex-1">
        <p className="font-display text-xl leading-tight text-[#23395D] sm:text-3xl">
          {returnMessage}
        </p>
        <p
          aria-live="polite"
          className={`mt-1 inline-block rounded-lg px-2 py-0.5 font-sans text-xs font-bold sm:text-sm ${
            lineIndex !== null
              ? "border-2 border-[#23395D] bg-[#FFFAF0] text-[#23395D] shadow-[2px_2px_0_#23395D]"
              : "px-0 text-[#1E1B18]"
          }`}
        >
          {lineIndex !== null
            ? POMPOM_LINES[lineIndex]
            : `Tap anywhere here to say hi to ${MASCOT_NAME}!`}
        </p>
      </div>
    </button>
  );
}
