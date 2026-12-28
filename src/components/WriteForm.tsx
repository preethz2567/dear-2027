"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { HandDrawnTitle } from "@/components/HandDrawnTitle";
import {
  AVATAR_FILES,
  getAvatarSrc,
  type AvatarFile,
} from "@/lib/avatars";

type Frequency = "monthly" | "random";
type Step = "avatar" | "note";

const MAX_NAME_LENGTH = 50;
const MAX_NOTE_LENGTH = 1000;
const TEXTAREA_BASE_HEIGHT_PX = 160; // 5 lines at 32px line-height
const TEXTAREA_EXTRA_LINES_PX = 128; // 4 extra empty lines below text as user types

const LINED_PAPER_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='32'%3E%3Cline x1='0' y1='31' x2='1' y2='31' stroke='%231E1B18' stroke-opacity='0.18' stroke-width='1'/%3E%3C/svg%3E\")";

export function WriteForm() {
  const router = useRouter();
  const noteTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [step, setStep] = useState<Step>("avatar");
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarFile | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [slowSubmit, setSlowSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleNoteChange(value: string) {
    setNote(value);
    const el = noteTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.max(
      TEXTAREA_BASE_HEIGHT_PX,
      el.scrollHeight + TEXTAREA_EXTRA_LINES_PX
    );
    el.style.height = `${nextHeight}px`;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAvatar) {
      setError("Please pick an avatar first.");
      setStep("avatar");
      return;
    }

    setSubmitting(true);
    setSlowSubmit(false);
    setError(null);

    const slowTimer = window.setTimeout(() => setSlowSubmit(true), 8000);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          name,
          note,
          frequency,
          avatar: selectedAvatar,
        }),
      });

      const data = (await response.json()) as {
        status?: string;
        writerId?: string;
        aiError?: string | null;
        welcomeEmailSent?: boolean;
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to submit your note.");
        setSubmitting(false);
        return;
      }

      if (data.writerId) {
        const params = new URLSearchParams();
        if (data.aiError) params.set("aiError", "1");
        if (data.welcomeEmailSent) params.set("welcomeEmail", "1");
        const query = params.toString() ? `?${params.toString()}` : "";
        router.push(`/write/result/${data.writerId}${query}`);
        return;
      }

      setError("Unable to submit your note.");
      setSubmitting(false);
    } catch {
      router.refresh();
      setError(
        "This is taking longer than expected. If your note was saved, refreshing will open your letters."
      );
      setSubmitting(false);
    } finally {
      window.clearTimeout(slowTimer);
      window.clearTimeout(timeoutId);
    }
  }

  if (submitting) {
    return (
      <section
        aria-live="polite"
        className="flex w-full max-w-md flex-col items-center border-[3px] border-[#23395D] bg-[#FFFAF0] px-8 py-12 text-center shadow-[6px_6px_0_#23395D]"
      >
        <Image
          src="/stickers/envelope-flowers.png"
          alt=""
          width={200}
          height={200}
          priority
          className="animate-envelope-bob h-36 w-auto sm:h-44"
        />
        <p className="mt-5 font-display text-3xl text-[#23395D]">
          Writing your letter...
        </p>
        {slowSubmit && (
          <p className="mt-2 font-sans text-sm font-semibold text-[#23395D]">
            Still sealing your letter, almost there...
          </p>
        )}
      </section>
    );
  }

  if (step === "avatar") {
    return (
      <section
        aria-labelledby="avatar-heading"
        className="flex w-full max-w-2xl flex-col items-center border-[3px] border-[#23395D] bg-[#F2F7FC] px-5 py-8 text-center shadow-[6px_6px_0_#23395D] sm:px-8 sm:py-10"
      >
        <HandDrawnTitle
          id="avatar-heading"
          className="text-4xl sm:text-5xl"
        >
          Pick your avatar
        </HandDrawnTitle>
        <p className="mt-2 font-sans text-sm font-semibold text-[#23395D] sm:text-base">
          Choose a stamp for the top corner of your letters.
        </p>

        <div
          role="group"
          aria-label="Avatar choices"
          className="my-7 grid grid-cols-3 gap-4 sm:grid-cols-4 sm:gap-5 md:grid-cols-5"
        >
          {AVATAR_FILES.map((file, index) => {
            const isSelected = selectedAvatar === file;
            return (
              <button
                key={file}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Select avatar ${index + 1}`}
                onClick={() => {
                  setSelectedAvatar(file);
                  setError(null);
                }}
                className={`relative inline-flex h-24 w-24 cursor-pointer items-center justify-center rounded-full p-0.5 transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#23395D] motion-reduce:transition-none sm:h-28 sm:w-28 ${
                  isSelected
                    ? "-rotate-3 border-[3px] border-[#23395D] bg-[#FFFAF0] shadow-[4px_4px_0_#23395D]"
                    : "border-2 border-[#23395D]/25 hover:scale-105"
                }`}
              >
                <Image
                  src={getAvatarSrc(file)}
                  alt=""
                  width={112}
                  height={112}
                  className="h-full w-full rounded-full object-cover"
                />
                {isSelected && (
                  <Image
                    src="/stickers/star.png"
                    alt=""
                    width={36}
                    height={35}
                    className="pointer-events-none absolute -right-2 -top-2 h-8 w-auto rotate-12"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!selectedAvatar}
          onClick={() => {
            if (selectedAvatar) {
              setStep("note");
              setError(null);
            }
          }}
          className="cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-8 py-3 font-sans text-lg font-extrabold text-[#FFFDF8] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none"
        >
          Next
        </button>

        {error && (
          <p role="alert" className="mt-3 text-sm font-bold text-[#E4483A]">
            {error}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="note-heading"
      className="relative w-full max-w-2xl border-[3px] border-[#23395D] bg-[#FFFAF0] px-4 pb-9 pt-8 shadow-[6px_6px_0_#23395D] sm:px-10 sm:pb-10 sm:pt-10"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <HandDrawnTitle
            id="note-heading"
            className="text-3xl sm:text-4xl"
          >
            Write your note
          </HandDrawnTitle>
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setStep("avatar")}
              className="cursor-pointer rounded-lg border-2 border-[#23395D] bg-[#FFFAF0] px-3 py-1 text-xs font-bold text-[#23395D] shadow-[2px_2px_0_#23395D] hover:bg-[#DCE8F5]"
            >
              Back
            </button>
          </div>
        </div>

        {selectedAvatar && (
          <div className="rotate-3 border-2 border-dashed border-[#E4483A] bg-[#FFFAF0] p-1 shadow-[2px_2px_0_#23395D]">
            <Image
              src={getAvatarSrc(selectedAvatar)}
              alt="Selected avatar stamp"
              width={64}
              height={64}
              className="h-14 w-14 object-cover sm:h-16 sm:w-16"
            />
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block font-sans text-sm font-extrabold text-[#1E1B18]"
          >
            Your name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            maxLength={MAX_NAME_LENGTH}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="How should future you be addressed?"
            required
            className="w-full rounded-lg border-2 border-[#1E1B18] bg-[#FFFDF8] px-3.5 py-2.5 font-sans text-base text-[#1E1B18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18]"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label
              htmlFor="note"
              className="font-sans text-sm font-extrabold text-[#1E1B18]"
            >
              What do you want future you to hear?
            </label>
            <span className="font-sans text-xs font-bold text-[#1E1B18]/75">
              {note.length}/{MAX_NOTE_LENGTH}
            </span>
          </div>
          <p className="mb-2 font-sans text-xs font-semibold leading-relaxed text-[#23395D]">
            Share your hopes, worries, or reminders for 2027. Pompom will turn
            this into 12 comforting letters sent to you throughout the year.
          </p>
          <textarea
            ref={noteTextareaRef}
            id="note"
            name="note"
            rows={5}
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder="Write what you want future you to hear throughout the year..."
            required
            style={{
              backgroundImage: LINED_PAPER_BG,
              backgroundAttachment: "local",
              minHeight: `${TEXTAREA_BASE_HEIGHT_PX}px`,
            }}
            className="w-full resize-none overflow-hidden rounded-lg border-2 border-[#1E1B18] bg-[#FFFDF8] px-3.5 py-1.5 font-sans text-base leading-8 text-[#1E1B18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18]"
          />
        </div>

        <fieldset>
          <legend className="mb-2 font-sans text-sm font-extrabold text-[#1E1B18]">
            How often should letters arrive?
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer flex-col border-2 border-dashed px-4 py-3 transition-transform focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1E1B18] motion-reduce:transition-none ${
                frequency === "monthly"
                  ? "-rotate-1 border-[#E4483A] bg-[#F7A8B0]/25 shadow-[3px_3px_0_#1E1B18]"
                  : "border-[#1E1B18]/40 bg-[#FFFDF8] hover:border-[#1E1B18]"
              }`}
            >
              <input
                type="radio"
                name="frequency"
                value="monthly"
                checked={frequency === "monthly"}
                onChange={() => setFrequency("monthly")}
                className="sr-only"
              />
              <span className="font-display text-2xl text-[#1E1B18]">
                Monthly
              </span>
              <span className="font-sans text-xs font-semibold text-[#1E1B18]/80">
                One letter every month through 2027
              </span>
            </label>

            <label
              className={`flex cursor-pointer flex-col border-2 border-dashed px-4 py-3 transition-transform focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1E1B18] motion-reduce:transition-none ${
                frequency === "random"
                  ? "rotate-1 border-[#E4483A] bg-[#F7A8B0]/25 shadow-[3px_3px_0_#1E1B18]"
                  : "border-[#1E1B18]/40 bg-[#FFFDF8] hover:border-[#1E1B18]"
              }`}
            >
              <input
                type="radio"
                name="frequency"
                value="random"
                checked={frequency === "random"}
                onChange={() => setFrequency("random")}
                className="sr-only"
              />
              <span className="font-display text-2xl text-[#1E1B18]">
                Surprise me
              </span>
              <span className="font-sans text-xs font-semibold text-[#1E1B18]/80">
                12 random dates across 2027
              </span>
            </label>
          </div>
        </fieldset>

        <p className="font-sans text-xs font-semibold leading-relaxed text-[#1E1B18]/80">
          Your note is processed by Google&apos;s AI to write your letters, so
          please do not include sensitive personal details.
        </p>

        {error && (
          <p role="alert" className="text-sm font-bold text-[#E4483A]">
            {error}
          </p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-xl border-[3px] border-[#23395D] bg-[#23395D] px-7 py-3.5 font-sans text-lg font-extrabold text-[#FFFDF8] shadow-[4px_4px_0_#1E1B18] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#1E1B18] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-[2px_2px_0_#1E1B18] motion-reduce:transition-none sm:w-auto"
          >
            Seal my letter
          </button>
        </div>
      </form>
    </section>
  );
}
