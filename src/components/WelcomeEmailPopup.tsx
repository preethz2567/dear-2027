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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/45 px-4 py-6"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-full max-w-md border-[3px] border-[#23395D] bg-[#FFFAF0] px-6 pb-7 pt-10 text-center shadow-[8px_8px_0_#23395D]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2 -rotate-2">
          <GinghamTape />
        </div>

        <div className="mb-3 flex justify-center">
          <Image
            src="/stickers/envelope-flowers.png"
            alt=""
            width={112}
            height={112}
            className="h-20 w-auto"
          />
        </div>

        <h2
          id="welcome-popup-title"
          className="font-display text-3xl text-[#23395D]"
        >
          Quick mission from {MASCOT_NAME}!
        </h2>

        <p className="mt-3 font-sans text-base leading-relaxed text-[#1E1B18]">
          Your preview is right here, but {MASCOT_NAME} needs one tiny favor!
          Your welcome mail often sneaks into <strong>Promotions</strong> or{" "}
          <strong>Spam</strong>. Open it and move it to{" "}
          <strong>Primary</strong> (or mark &lsquo;Not spam&rsquo;) so your
          2027 letters don&rsquo;t get lost on the way!
        </p>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-6 cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-7 py-2.5 text-base font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
        >
          On it, {MASCOT_NAME}!
        </button>
      </div>
    </div>
  );
}
