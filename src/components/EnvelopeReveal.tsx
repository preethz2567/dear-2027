"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { getAvatarSrc, type AvatarFile } from "@/lib/avatars";
import { stripLeadingDateLine } from "@/lib/gemini";

interface EnvelopeRevealProps {
  writerId: string;
  subject: string | null;
  body: string | null;
  sendDateLabel: string | null;
  aiError: boolean;
  avatarFile: AvatarFile | null;
}

function isHandwrittenLine(
  line: string,
  index: number,
  lastNonEmptyIndex: number
): boolean {
  const trimmed = line.trim().toLowerCase();
  return (
    index === lastNonEmptyIndex ||
    trimmed.startsWith("dear ") ||
    trimmed.startsWith("with love")
  );
}

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function EnvelopeReveal({
  writerId,
  subject,
  body,
  sendDateLabel,
  aiError,
  avatarFile,
}: EnvelopeRevealProps) {
  const storageKey = `dear2027_opened_${writerId}`;
  const [justOpened, setJustOpened] = useState(false);

  const openedInStorage = useSyncExternalStore(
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

  const opened = justOpened || openedInStorage;

  function handleOpen() {
    setJustOpened(true);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage access errors
    }
  }

  if (!opened) {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open your letter from past you"
          className="group cursor-pointer rounded-2xl border-[3px] border-dashed border-[#23395D] bg-[#FFFAF0] px-8 py-8 shadow-[5px_5px_0_#23395D] transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#23395D] motion-reduce:transition-none"
        >
          <Image
            src="/stickers/envelope-flowers.png"
            alt=""
            width={220}
            height={220}
            priority
            className="mx-auto h-40 w-auto transition-transform group-hover:rotate-2 motion-reduce:transition-none sm:h-48"
          />
          <span className="mt-4 inline-block rounded-lg border-2 border-[#23395D] bg-[#23395D] px-5 py-2 font-sans text-base font-extrabold text-[#FFFDF8] shadow-[2px_2px_0_#1E1B18]">
            Tap to open your preview letter
          </span>
        </button>
      </div>
    );
  }

  const lines = body ? stripLeadingDateLine(body).split(/\r?\n/) : [];
  let lastNonEmptyIndex = -1;
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (lines[i].trim().length > 0) {
      lastNonEmptyIndex = i;
      break;
    }
  }

  return (
    <article className="relative w-full border-[3px] border-[#23395D] bg-[#FFFAF0] px-6 pb-10 pt-8 shadow-[6px_6px_0_#23395D] transition-opacity duration-300 motion-reduce:transition-none sm:px-10 sm:pb-12 sm:pt-10">
      {/* Avatar as a postage stamp in the top-right corner */}
      {avatarFile && (
        <div className="float-right mb-3 ml-4 rotate-3 border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] p-1 shadow-[2px_2px_0_#23395D]">
          <Image
            src={getAvatarSrc(avatarFile)}
            alt="Your chosen avatar stamp"
            width={68}
            height={68}
            className="h-14 w-14 object-cover sm:h-16 sm:w-16"
          />
        </div>
      )}

      {subject && body ? (
        <div className="max-w-prose">
          {sendDateLabel && (
            <p className="mb-1 text-xs font-extrabold tracking-wide text-[#E4483A]">
              Preview for {sendDateLabel}
            </p>
          )}
          <h2 className="mb-6 font-sans text-lg font-extrabold text-[#1E1B18] sm:text-xl">
            {subject}
          </h2>

          <div className="space-y-3 text-base leading-relaxed text-[#1E1B18]">
            {lines.map((line, index) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={index} className="h-2" aria-hidden="true" />;
              }
              if (isHandwrittenLine(trimmed, index, lastNonEmptyIndex)) {
                return (
                  <p
                    key={index}
                    className="font-display text-2xl leading-snug text-[#1E1B18] sm:text-[1.75rem]"
                  >
                    {trimmed}
                  </p>
                );
              }
              return (
                <p key={index} className="font-sans">
                  {trimmed}
                </p>
              );
            })}
          </div>
        </div>
      ) : (
        <p
          role="status"
          className="max-w-prose font-sans text-base font-semibold text-[#1E1B18]"
        >
          {aiError
            ? "Your note and schedule were saved, but the AI preview could not be generated right now. Your letters will still be generated at send time."
            : "No preview letter is available yet. Your letters will be generated at send time."}
        </p>
      )}
    </article>
  );
}
