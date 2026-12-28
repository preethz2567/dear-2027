"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { GinghamTape } from "@/components/GinghamTape";
import { MASCOT_NAME } from "@/lib/constants";

interface WelcomeEmailPopupProps {
  writerId: string;
  shouldShow: boolean;
}

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function WelcomeEmailPopup({
  writerId,
  shouldShow,
}: WelcomeEmailPopupProps) {
  const storageKey = `dear2027_inbox_confirmed_${writerId}`;
  const [confirmedLocal, setConfirmedLocal] = useState(false);

  const confirmedInStorage = useSyncExternalStore(
    subscribeToStorage,
    () => {
      try {
        return window.localStorage.getItem(storageKey) === "1";
      } catch {
        return false;
      }
    },
    () => false
  );

  const isConfirmed = confirmedLocal || confirmedInStorage;
  const [open, setOpen] = useState(() => shouldShow);
  const [checked, setChecked] = useState(false);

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
  }, [shouldShow]);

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

  function handleConfirmDone() {
    if (!checked) return;
    setConfirmedLocal(true);
    setOpen(false);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setChecked(isConfirmed);
          setOpen(true);
        }}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#23395D] px-3.5 py-1.5 font-sans text-xs font-extrabold shadow-[2px_2px_0_#23395D] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none sm:text-sm ${
          isConfirmed
            ? "bg-[#E8F4EC] text-[#23395D]"
            : "bg-[#FFF6D6] text-[#23395D]"
        }`}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#23395D] bg-[#FFFAF0] text-[11px] font-black text-[#23395D]"
        >
          i
        </span>
        <span>
          {isConfirmed
            ? "Inbox setup done (view steps)"
            : "Important: make sure your 12 letters reach your inbox"}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-popup-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E1B18]/50 px-4 py-6"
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
                className="h-24 w-auto sm:h-28"
              />
              <span className="mt-1 inline-block rounded-full border-2 border-[#23395D] bg-[#FCE8EC] px-3 py-0.5 font-sans text-xs font-extrabold text-[#23395D]">
                {MASCOT_NAME} says: &ldquo;Don&rsquo;t miss your letters!&rdquo;
              </span>
            </div>

            <h2
              id="welcome-popup-title"
              className="font-display text-2xl leading-tight text-[#23395D] sm:text-3xl"
            >
              One quick step so your letters reach your inbox
            </h2>

            <p className="mt-2 font-sans text-xs leading-relaxed text-[#1E1B18] sm:text-sm">
              For the next <strong>12 months</strong>, the letters you wrote to
              yourself will arrive by email. Right now, Gmail often puts our
              first mail in <strong>Promotions</strong>. Do this once so your
              letters go straight to your <strong>Primary</strong> inbox instead
              of getting lost:
            </p>

            <ol className="mt-3 space-y-1.5 rounded-xl border-2 border-dashed border-[#23395D] bg-[#F2F7FC] p-3 text-left font-sans text-xs leading-relaxed text-[#1E1B18] sm:text-sm">
              <li>
                <strong>1.</strong> Go to your email and look for the mail from{" "}
                <strong>Dear 2027</strong> (check <strong>Promotions</strong>).
              </li>
              <li>
                <strong>2.</strong> Open it, then tap the{" "}
                <strong>three dots (⋮) at the very top-right</strong> near the
                delete &amp; mail icons{" "}
                <span className="text-[#23395D]">
                  (not the dots inside the letter)
                </span>
                .
              </li>
              <li>
                <strong>3.</strong> Click <strong>Move to</strong> &rarr;{" "}
                <strong>Primary</strong>.
              </li>
            </ol>

            <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 rounded-lg border-2 border-[#23395D]/25 bg-[#FFFFFF] p-2.5 text-left font-sans text-xs font-bold text-[#23395D]">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#23395D]"
              />
              <span>
                Yes, I opened the Dear 2027 mail and moved it to Primary.
              </span>
            </label>

            <div className="mt-4 flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={!checked}
                onClick={handleConfirmDone}
                className="w-full cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-6 py-2.5 text-sm font-extrabold text-[#FFFAF0] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none sm:text-base"
              >
                Done, I moved it to Primary!
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer font-sans text-xs font-bold text-[#23395D] underline hover:text-[#1E1B18]"
              >
                I&rsquo;ll do this in a minute
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
