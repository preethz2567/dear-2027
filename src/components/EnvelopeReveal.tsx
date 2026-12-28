"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LetterReactions } from "@/components/LetterReactions";
import { getAvatarSrc, type AvatarFile } from "@/lib/avatars";
import { stripLeadingDateLine } from "@/lib/gemini";
import type { LetterReaction } from "@/lib/reactions";

interface EnvelopeRevealProps {
  writerId: string;
  previewLetterId?: string | null;
  previewReaction?: LetterReaction | null;
  isPreviewUnlocked?: boolean;
  subject: string | null;
  body: string | null;
  sendDateLabel: string | null;
  aiError: boolean;
  avatarFile: AvatarFile | null;
}

const HEART_BURST_PARTICLES = [
  { tx: "-48px", ty: "-44px", rot: "-18deg", color: "#F7A8B0" },
  { tx: "0px", ty: "-58px", rot: "6deg", color: "#E4483A" },
  { tx: "48px", ty: "-42px", rot: "20deg", color: "#F7A8B0" },
  { tx: "-58px", ty: "-10px", rot: "-24deg", color: "#E4483A" },
  { tx: "58px", ty: "-12px", rot: "22deg", color: "#F7A8B0" },
] as const;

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
  previewLetterId = null,
  previewReaction = null,
  isPreviewUnlocked = false,
  subject,
  body,
  sendDateLabel,
  aiError,
  avatarFile,
}: EnvelopeRevealProps) {
  const router = useRouter();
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
      <div className="flex flex-col items-center py-2 text-center">
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open your letter from past you"
          className="group cursor-pointer rounded-2xl border-[3px] border-dashed border-[#23395D] bg-[#FFFAF0] px-5 py-5 shadow-[5px_5px_0_#23395D] transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#23395D] motion-reduce:transition-none sm:px-7 sm:py-6"
        >
          <Image
            src="/stickers/envelope-flowers.png"
            alt=""
            width={220}
            height={220}
            priority
            className="mx-auto h-28 w-auto transition-transform group-hover:rotate-2 motion-reduce:transition-none sm:h-36"
          />
          <span className="mt-3 inline-block rounded-lg border-2 border-[#23395D] bg-[#23395D] px-4 py-1.5 font-sans text-sm font-extrabold text-[#FFFDF8] shadow-[2px_2px_0_#1E1B18] sm:text-base">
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
    <div className="relative flex w-full flex-col gap-5">
      {justOpened && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 motion-reduce:hidden"
        >
          {HEART_BURST_PARTICLES.map((particle, index) => (
            <svg
              key={index}
              viewBox="0 0 24 24"
              fill="none"
              style={
                {
                  "--tx": particle.tx,
                  "--ty": particle.ty,
                  "--rot": particle.rot,
                } as CSSProperties
              }
              className="animate-heart-burst absolute left-0 top-0 h-6 w-6"
            >
              <path
                d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.5 6.2 4.5 8.8 4.5C10.4 4.5 11.5 5.4 12 6.5C12.5 5.4 13.6 4.5 15.2 4.5C17.8 4.5 20 6.5 20 9.2C20 15.2 12 20.5 12 20.5Z"
                fill={particle.color}
                stroke="#23395D"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          ))}
        </div>
      )}

      <article className="relative w-full border-[3px] border-[#23395D] bg-[#FFFAF0] px-5 pb-7 pt-6 shadow-[6px_6px_0_#23395D] transition-opacity duration-300 motion-reduce:transition-none sm:px-8 sm:pb-9 sm:pt-8">
      {/* Avatar as a postage stamp in the top-right corner */}
      {avatarFile && (
        <div className="float-right mb-2 ml-3 rotate-3 border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] p-1 shadow-[2px_2px_0_#23395D]">
          <Image
            src={getAvatarSrc(avatarFile)}
            alt="Your chosen avatar stamp"
            width={68}
            height={68}
            className="h-12 w-12 object-cover sm:h-14 sm:w-14"
          />
        </div>
      )}

      {subject && body ? (
        <div className="max-w-prose">
          <p className="mb-1 text-xs font-extrabold tracking-wide text-[#E4483A]">
            {sendDateLabel ? `Preview for ${sendDateLabel}` : "Welcome kickoff preview"}
          </p>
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
        <div role="status" className="max-w-prose space-y-3">
          <p className="font-sans text-base font-semibold text-[#1E1B18]">
            {aiError
              ? "Your note and schedule were saved, and Pompom is still finishing your preview letter. Tap refresh in a few seconds to read it."
              : "No preview letter is available yet. Your letters will be generated at send time."}
          </p>
          {aiError && (
            <button
              type="button"
              onClick={() => router.refresh()}
              className="cursor-pointer rounded-lg border-2 border-[#23395D] bg-[#23395D] px-4 py-2 font-sans text-xs font-extrabold text-[#FFFDF8] shadow-[2px_2px_0_#1E1B18] hover:opacity-90"
            >
              Refresh letter
            </button>
          )}
        </div>
      )}
      </article>

      {isPreviewUnlocked && previewLetterId && subject && body && (
        <LetterReactions
          letterId={previewLetterId}
          initialReaction={previewReaction}
        />
      )}
    </div>
  );
}
