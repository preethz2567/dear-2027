"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Frequency = "monthly" | "random";

const MAX_NAME_LENGTH = 50;
const MAX_NOTE_LENGTH = 1000;

export default function WritePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [neutralMessage, setNeutralMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setNeutralMessage(null);

    try {
      const response = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, note, frequency }),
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

      if (data.status === "created" && data.writerId) {
        const query = data.aiError ? "?aiError=1" : "";
        router.push(`/write/result/${data.writerId}${query}`);
        return;
      }

      setNeutralMessage(
        "Thank you. If this email is eligible, your note has been saved and your letters have been scheduled."
      );
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Write a Note to Your Future Self</h1>
      <p>
        <Link href="/">Back home</Link>
      </p>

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
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
      {neutralMessage && <p role="status">{neutralMessage}</p>}
    </main>
  );
}
