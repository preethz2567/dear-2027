"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AVATAR_FILES,
  getAvatarSrc,
  type AvatarFile,
} from "@/lib/avatars";

type Frequency = "monthly" | "random";
type Step = "avatar" | "note";

const MAX_NAME_LENGTH = 50;
const MAX_NOTE_LENGTH = 1000;

export function WriteForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("avatar");
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarFile | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedAvatar) {
      setError("Please pick an avatar first.");
      setStep("avatar");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Unable to submit your note.");
        return;
      }

      if (data.writerId) {
        const query = data.aiError ? "?aiError=1" : "";
        router.push(`/write/result/${data.writerId}${query}`);
        return;
      }

      setError("Unable to submit your note.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "avatar") {
    return (
      <section aria-labelledby="avatar-heading">
        <h2 id="avatar-heading">Pick your avatar</h2>
        <div
          role="group"
          aria-label="Avatar choices"
          className="my-4 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5"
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
                className={`inline-flex h-20 w-20 items-center justify-center rounded-full p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
                  isSelected
                    ? "ring-4 ring-current"
                    : "ring-1 ring-neutral-300"
                }`}
              >
                <Image
                  src={getAvatarSrc(file)}
                  alt=""
                  width={80}
                  height={80}
                  className="h-full w-full rounded-full object-cover"
                />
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
        >
          Next
        </button>

        {error && <p role="alert">{error}</p>}
      </section>
    );
  }

  return (
    <>
      {selectedAvatar && (
        <div className="my-4 flex items-center gap-4">
          <Image
            src={getAvatarSrc(selectedAvatar)}
            alt="Selected avatar"
            width={64}
            height={64}
            className="h-16 w-16 rounded-full object-cover"
          />
          <button type="button" onClick={() => setStep("avatar")}>
            Change avatar
          </button>
        </div>
      )}

      <p>
        Note: Your note is processed by Google&apos;s AI to write your letters,
        so please do not include sensitive personal details.
      </p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">Name (max {MAX_NAME_LENGTH} characters)</label>
          <input
            id="name"
            name="name"
            type="text"
            maxLength={MAX_NAME_LENGTH}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="note">
            Note ({note.length}/{MAX_NOTE_LENGTH} characters)
          </label>
          <textarea
            id="note"
            name="note"
            rows={5}
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="frequency">Frequency</label>
          <select
            id="frequency"
            name="frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as Frequency)}
          >
            <option value="monthly">Monthly</option>
            <option value="random">Random</option>
          </select>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? "Saving and generating preview..." : "Save note"}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
    </>
  );
}
