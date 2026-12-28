"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { GinghamTape } from "@/components/GinghamTape";
import { MASCOT_NAME } from "@/lib/constants";

interface WelcomeEmailPopupProps {
  writerId: string;
  shouldShow: boolean;
}

export function WelcomeEmailPopup({
  writerId,
  shouldShow,
}: WelcomeEmailPopupProps) {
  const [open, setOpen] = useState(shouldShow);

  useEffect(() => {
    if (!shouldShow) return;

    const url = new URL(window.location.href);
    if (url.searchParams.has("welcomeEmail")) {
      url.searchParams.delete("welcomeEmail");
      const nextSearch = url.searchParams.toString();
      window.history.replaceState(
        null,
        "",
        `${url.pathname}${nextSearch ? `?${nextSearch}` : ""}`
      );
    }
  }, [shouldShow, writerId]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E1B18]/45 px-4 py-6"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative my-auto w-full max-w-md border-[3px] border-[#23395D] bg-[#FFFAF0] px-5 pb-6 pt-10 text-center shadow-[8px_8px_0_#23395D] sm:px-6 sm:pb-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <GinghamTape />
        </div>

        <div className="mb-2 flex flex-col items-center">
          <Image
            src="/stickers/pompom-please.png"
            alt={`${MASCOT_NAME} asking please`}
            width={116}
            height={180}
            className="h-28 w-auto"
          />
          <span className="mt-1 inline-block rounded-full border-2 border-[#23395D] bg-[#FCE8EC] px-3 py-0.5 font-sans text-xs font-extrabold text-[#23395D]">
            {MASCOT_NAME} says: &ldquo;Pretty please?&rdquo;
          </span>
        </div>

        <h2
          id="welcome-popup-title"
          className="font-display text-3xl text-[#23395D]"
        >
          Rescue {MASCOT_NAME} from Promotions!
        </h2>

        <p className="mt-2 font-sans text-sm leading-relaxed text-[#1E1B18]">
          Your welcome mail just arrived! If it stays in{" "}
          <strong>Promotions</strong>, your 2027 letters can stay hidden there
          all year. Do this quick 10-second fix so every letter lands in your
          main inbox:
        </p>

        <ol className="mt-3 space-y-1.5 rounded-xl border-2 border-dashed border-[#23395D] bg-[#F2F7FC] p-3 text-left font-sans text-xs leading-relaxed text-[#1E1B18] sm:text-sm">
          <li>
            <strong>1.</strong> Open your welcome mail in{" "}
            <strong>Promotions</strong>.
          </li>
          <li>
            <strong>2.</strong> Tap the <strong>three dots (⋮)</strong> at the{" "}
            <strong>very top-right near the delete &amp; mail icons</strong>{" "}
            <span className="text-[#23395D]">
              (not the dots inside the message)
            </span>
            .
          </li>
          <li>
            <strong>3.</strong> Tap <strong>Move to</strong> &rarr;{" "}
            <strong>Primary</strong> (out of Primary, Social, and Updates).
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-5 cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-7 py-2.5 text-base font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
        >
          On it, {MASCOT_NAME}!
        </button>
      </div>
    </div>
  );
}
